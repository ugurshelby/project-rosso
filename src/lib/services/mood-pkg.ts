import 'server-only'
import { createServiceClient } from '@/lib/supabase/server'
import { ensureValidToken } from '@/lib/services/token-refresh'
import { systemLog } from '@/lib/observability/logger'

/**
 * Mood (an) listeleri paketi üretimi + haftalık Spotify senkronu.
 * `worker/app/pipeline/mood_pkg_runner.py` + `mood_weekly_sync_runner.py`'nin
 * TS portu (01-yillik-kontrolsuz-calisma-plani.md devamı, 2026-09-16).
 *
 * TAZELİK: B · Günlük. Kullanıcı başına 12 paket (`MOOD_KEYS`).
 *
 * ⚠ ANAHTARLAR `web/src/lib/analytics/mood.ts` → `MOODS` ile AYNI olmalı;
 * `build_mood_pkg` SQL fonksiyonu geçersiz anahtarı reddeder — ayrışma
 * sessiz kalmaz, RPC hata verir.
 *
 * ⚠ `/api/mood/create-playlist` PAKETE BAĞLI DEĞİLDİR (bilinçli, Python
 * yorumundan aynen taşındı): o uç kullanıcının Spotify hesabına GERÇEK
 * playlist yazıyor. Pakete bağlansaydı kullanıcı "şu an" değil "gece yarısı
 * üretilmiş" listeyi Spotify'a yazardı.
 *
 * 2026-09-18 katalog yeniden kurgusu (migration 0309/0310): 10→12 mood-key,
 * ek olarak `runYearPkg` (Your Years, statik yıllık arşiv) eklendi.
 */

const STALE_AFTER_HOURS = 20

const MOOD_KEYS = [
  'quiet_side',
  'full_throttle',
  'locked_in',
  'no_limit',
  'closer',
  'miles_away',
  'gece_217',
  'your_day',
  'first_light',
  'daylight',
  'dusk',
  'nocturne',
] as const

export interface MoodPkgResult {
  outcome: 'empty' | 'success' | 'partial' | 'error'
  usersProcessed: number
  moodsWritten: number
  skipped: number
  empty: number
  errors: number
  error?: string
}

async function needsRefresh(
  supabase: Awaited<ReturnType<typeof createServiceClient>>,
  userId: string,
): Promise<boolean> {
  const cutoff = new Date(Date.now() - STALE_AFTER_HOURS * 60 * 60 * 1000).toISOString()
  try {
    const { data } = await supabase
      .from('mood_pkg')
      .select('generated_at')
      .eq('user_id', userId)
      .gte('generated_at', cutoff)
      .limit(1)
    return !(data && data.length > 0)
  } catch {
    // Kontrol edilemiyorsa ÜRET — bayat veri göstermektense fazladan
    // hesaplamak yeğdir.
    return true
  }
}

/** Bayat paketi olan kullanıcılar için `build_mood_pkg` çağırır (10 mood). */
export async function runMoodPkg(force = false): Promise<MoodPkgResult> {
  const supabase = await createServiceClient()

  let userIds: string[]
  try {
    const { data } = await supabase.rpc('recap_real_user_ids')
    userIds = Array.from(new Set((data as string[] | null)?.filter(Boolean) ?? [])).sort()
  } catch (err) {
    return {
      outcome: 'error',
      usersProcessed: 0,
      moodsWritten: 0,
      skipped: 0,
      empty: 0,
      errors: 0,
      error: err instanceof Error ? err.message : String(err),
    }
  }

  if (userIds.length === 0) {
    return { outcome: 'empty', usersProcessed: 0, moodsWritten: 0, skipped: 0, empty: 0, errors: 0 }
  }

  let processed = 0
  let moodsWritten = 0
  let skipped = 0
  let emptyMoods = 0
  let errors = 0

  for (const uid of userIds) {
    if (!force && !(await needsRefresh(supabase, uid))) {
      skipped += 1
      continue
    }

    // ⚠ Mood-içi paralelleştirme (2026-09-18, 10→12 key genişlemesiyle
    // eklendi): kullanıcı başına 12 RPC çağrısı artık Promise.all ile
    // eşzamanlı — Supabase pooler tipik 15-60 bağlantı destekler, 12 paralel
    // güvenli. Kullanıcılar ARASI sıralılık bilinçli korunuyor (hata
    // izolasyonu — bir kullanıcının hatası diğerini etkilemesin).
    let userHadWrite = false
    const results = await Promise.allSettled(
      MOOD_KEYS.map((moodKey) =>
        supabase.rpc('build_mood_pkg', { p_user_id: uid, p_mood_key: moodKey }).then(({ data, error }) => {
          if (error) throw error
          return { moodKey, data }
        }),
      ),
    )
    for (const result of results) {
      if (result.status === 'fulfilled') {
        // RPC false dönerse: bu mood için yeterli veri yok. Hata DEĞİL.
        if (result.value.data === false) {
          emptyMoods += 1
        } else {
          moodsWritten += 1
          userHadWrite = true
        }
      } else {
        errors += 1
        void systemLog({
          operation: 'mood_pkg',
          userId: uid,
          severity: 'warn',
          errorMessage: `${result.reason instanceof Error ? result.reason.message : String(result.reason)}`,
        })
      }
    }

    if (userHadWrite) processed += 1
  }

  const outcome: MoodPkgResult['outcome'] =
    processed === 0 && errors > 0
      ? 'error'
      : errors > 0
        ? 'partial'
        : processed === 0
          ? 'empty' // hepsi taze ya da verisiz — normal durum
          : 'success'

  return { outcome, usersProcessed: processed, moodsWritten, skipped, empty: emptyMoods, errors }
}

// ─────────────────────── haftalık Spotify senkronu ───────────────────────

/** Spotify tek istekte max 100 URI kabul eder (replace dahil). */
const MAX_TRACKS_PER_REPLACE = 100

export interface MoodWeeklySyncResult {
  outcome: 'empty' | 'success' | 'partial' | 'error'
  synced: number
  skipped: number
  errors: number
  error?: string
}

/**
 * Senkron açık mood'ların Spotify playlist'ini taze pakete göre günceller.
 * `mood_pkg_runner`'dan SONRA çalışmalı (paket taze olmalı) — bkz. `runMoodPkgAndSync`.
 */
export async function runMoodWeeklySync(): Promise<MoodWeeklySyncResult> {
  const supabase = await createServiceClient()

  let candidates: Array<{ user_id: string; mood_key: string; exported_playlist_id: string }>
  try {
    const { data, error } = await supabase.rpc('get_mood_weekly_sync_candidates')
    if (error) throw error
    candidates = (data as typeof candidates | null) ?? []
  } catch (err) {
    return { outcome: 'error', synced: 0, skipped: 0, errors: 0, error: err instanceof Error ? err.message : String(err) }
  }

  if (candidates.length === 0) {
    return { outcome: 'empty', synced: 0, skipped: 0, errors: 0 }
  }

  let synced = 0
  let skipped = 0
  let errors = 0

  for (const row of candidates) {
    const { user_id: userId, mood_key: moodKey, exported_playlist_id: playlistId } = row
    if (!userId || !moodKey || !playlistId) {
      skipped += 1
      continue
    }

    try {
      const { data: pkg } = await supabase
        .from('mood_pkg')
        .select('payload')
        .eq('user_id', userId)
        .eq('mood_key', moodKey)
        .maybeSingle()

      const payload = (pkg?.payload as Array<{ spotify_id?: string }> | null) ?? []
      const spotifyIds = payload.map((t) => t.spotify_id).filter((v): v is string => Boolean(v))

      if (spotifyIds.length === 0) {
        skipped += 1
        continue
      }

      // ⚠ Kırpma YASAK — sınır aşılırsa hiç yazma, görünür şekilde atla
      // (eksik şarkı yazıp "senkronlandı" demektense).
      if (spotifyIds.length > MAX_TRACKS_PER_REPLACE) {
        skipped += 1
        void systemLog({
          operation: 'mood_weekly_sync',
          userId,
          severity: 'warn',
          errorMessage: `mood=${moodKey} track_count=${spotifyIds.length} > ${MAX_TRACKS_PER_REPLACE} — atlandı`,
        })
        continue
      }

      const token = await ensureValidToken(userId, 'spotify')
      if (!token) {
        skipped += 1
        continue
      }

      const uris = spotifyIds.map((sid) => `spotify:track:${sid}`)
      const res = await fetch(`https://api.spotify.com/v1/playlists/${playlistId}/tracks`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ uris }),
        signal: AbortSignal.timeout(15_000),
      })

      if (!res.ok) {
        errors += 1
        void systemLog({
          operation: 'mood_weekly_sync',
          userId,
          severity: 'warn',
          errorMessage: `mood=${moodKey} Spotify PUT ${res.status}`,
        })
        continue
      }

      synced += 1
    } catch (err) {
      errors += 1
      void systemLog({
        operation: 'mood_weekly_sync',
        userId,
        severity: 'warn',
        errorMessage: `mood=${moodKey}: ${err instanceof Error ? err.message : String(err)}`,
      })
    }
  }

  const outcome: MoodWeeklySyncResult['outcome'] =
    synced === 0 && errors > 0 ? 'error' : errors > 0 ? 'partial' : synced === 0 ? 'empty' : 'success'

  return { outcome, synced, skipped, errors }
}

// ─────────────────────────── Your Years ───────────────────────────

export interface YearPkgResult {
  outcome: 'empty' | 'success' | 'partial' | 'error'
  usersChecked: number
  yearsWritten: number
  errors: number
  error?: string
}

/**
 * Tamamlanmış her yıl için `year_pkg` üretir (yoksa). `build_year_pkg`
 * zaten var olan yılda `false` döner — bu fonksiyon her gün çağrılsa da
 * idempotent ve ucuz, fazladan iş yalnız yeni yıl geçişinde olur.
 *
 * Kapak üretimi (`generateYearCover`) yalnız YENİ üretilen yıllarda
 * tetiklenir — var olan/donmuş yıllara asla dokunulmaz.
 */
export async function runYearPkg(userIds: string[]): Promise<YearPkgResult> {
  const supabase = await createServiceClient()
  let yearsWritten = 0
  let errors = 0

  for (const uid of userIds) {
    try {
      const { data: years, error } = await supabase.rpc('completed_years_for_user', { p_user_id: uid })
      if (error) throw error
      for (const year of (years as number[] | null) ?? []) {
        const { data: built, error: buildErr } = await supabase.rpc('build_year_pkg', {
          p_user_id: uid,
          p_year: year,
        })
        if (buildErr) throw buildErr
        if (built) {
          yearsWritten += 1
          try {
            const { generateYearCover } = await import('@/lib/playlists/year-cover-generate')
            const coverUrl = await generateYearCover(year)
            if (coverUrl) {
              await supabase.from('year_pkg').update({ cover_url: coverUrl }).eq('user_id', uid).eq('year', year)
            }
          } catch (coverErr) {
            void systemLog({
              operation: 'year_pkg_cover',
              userId: uid,
              severity: 'warn',
              errorMessage: `year=${year}: ${coverErr instanceof Error ? coverErr.message : String(coverErr)}`,
            })
          }
        }
      }
    } catch (err) {
      errors += 1
      void systemLog({
        operation: 'year_pkg',
        userId: uid,
        severity: 'warn',
        errorMessage: err instanceof Error ? err.message : String(err),
      })
    }
  }

  const outcome: YearPkgResult['outcome'] =
    errors > 0 && yearsWritten === 0 ? 'error' : errors > 0 ? 'partial' : yearsWritten === 0 ? 'empty' : 'success'

  return { outcome, usersChecked: userIds.length, yearsWritten, errors }
}

/**
 * Orkestrasyon: mood_pkg → mood_weekly_sync → year_pkg (Python `mood_pkg.py`
 * `main()` ile aynı sıra — senkron TAZE pakete göre çalışmalı, ters sırada
 * dünün paketi Spotify'a yazılırdı). `year_pkg` ayrı cron maliyeti YARATMAZ —
 * aynı günlük turun son adımı, çoğu günde no-op (yeni yıl yoksa).
 * Her adımın hatası bir sonrakini bozmaz.
 */
export async function runMoodPkgAndSync(): Promise<{
  moodPkg: MoodPkgResult
  weeklySync: MoodWeeklySyncResult | null
  yearPkg: YearPkgResult | null
}> {
  const moodPkg = await runMoodPkg()

  let weeklySync: MoodWeeklySyncResult | null = null
  try {
    weeklySync = await runMoodWeeklySync()
  } catch (err) {
    void systemLog({
      operation: 'mood_weekly_sync',
      severity: 'error',
      errorMessage: `mood_weekly_sync başarısız — mood_pkg turu etkilenmedi: ${err instanceof Error ? err.message : String(err)}`,
    })
  }

  let yearPkg: YearPkgResult | null = null
  try {
    const supabase = await createServiceClient()
    const { data } = await supabase.rpc('recap_real_user_ids')
    const userIds = Array.from(new Set((data as string[] | null)?.filter(Boolean) ?? [])).sort()
    yearPkg = await runYearPkg(userIds)
  } catch (err) {
    void systemLog({
      operation: 'year_pkg',
      severity: 'error',
      errorMessage: `year_pkg başarısız — mood_pkg/weekly_sync turu etkilenmedi: ${err instanceof Error ? err.message : String(err)}`,
    })
  }

  return { moodPkg, weeklySync, yearPkg }
}
