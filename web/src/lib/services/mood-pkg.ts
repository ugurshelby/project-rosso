import { hataMetni } from '@/lib/utils/hata-metni'
import 'server-only'
import { createServiceClient } from '@/lib/supabase/server'
import { ensureValidToken } from '@/lib/services/token-refresh'
import { systemLog } from '@/lib/observability/logger'
import { havuzlaCalistir } from '@/lib/utils/havuz'
import { siraylaIsle } from '@/lib/cron/kullanici-sirasi-db'
import { moodSpotifyDurumunuDogrula } from '@/lib/services/mood-spotify-dogrula'
import type { MoodKey } from '@/lib/analytics/mood'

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

type ServiceClient = Awaited<ReturnType<typeof createServiceClient>>

/** Bir kullanıcının 12 mood'undan aynı anda kaçı üretilir (SQL RPC yükü). */
const MOOD_ESZAMANLILIK = 3

/**
 * Tek bir mood'u `build_mood_pkg` (SQL) ile üretir. Gizlenen parçalar,
 * uygunluk etiketleri ve sıralama SQL tarafında uygulanır.
 * @returns 'sql' | 'empty' — üretildi ya da veri yok.
 */
async function buildSingleMood(
  supabase: ServiceClient,
  userId: string,
  moodKey: MoodKey,
): Promise<'sql' | 'empty'> {
  const { data, error } = await supabase.rpc('build_mood_pkg', {
    p_user_id: userId,
    p_mood_key: moodKey,
  })
  if (error) throw error
  return data === false ? 'empty' : 'sql'
}

export { hataMetni }

export interface KullaniciMoodSonucu {
  moodsWritten: number
  skipped: number
  empty: number
  errors: number
}

/**
 * TEK kullanıcının 12 mood paketini üretir (kayan sıranın iş birimi, 0342).
 *
 * Mood'ların HİÇBİRİ yazılamadıysa fırlatır — sıra kullanıcıyı geri
 * çekilmeyle yeniden dener. Kısmi hata (bazı mood'lar) başarı sayılır;
 * hatalı mood'lar systemLog'a düşer ve ertesi gün yeniden denenir.
 */
export async function kullanicininMoodlariniUret(
  supabase: ServiceClient,
  uid: string,
  force = false,
): Promise<KullaniciMoodSonucu> {
  const sonuc: KullaniciMoodSonucu = { moodsWritten: 0, skipped: 0, empty: 0, errors: 0 }

  const results = await havuzlaCalistir(MOOD_KEYS, MOOD_ESZAMANLILIK, async (moodKey) => {
    /*
     * DAVRANIŞ FRENİ (Efendim, 2026-09-18 §4): kullanıcı bu mood'da
     * hiçbir şey yapmadıysa (şarkı çıkarmadı, yeni dinleme yok) ve
     * paket 7 günden yeniyse pakete hiç dokunulmaz — liste gereksiz kaymaz.
     */
    if (!force) {
      const { data: gerekli } = await supabase.rpc('mood_needs_ai_recuration', {
        p_user_id: uid,
        p_mood_key: moodKey,
      })
      if (gerekli === false) return { moodKey, outcome: 'skipped' as const }
    }

    const outcome = await buildSingleMood(supabase, uid, moodKey as MoodKey)
    return { moodKey, outcome }
  })

  for (const result of results) {
    if (result.status === 'fulfilled') {
      const { outcome } = result.value
      if (outcome === 'skipped') {
        sonuc.skipped += 1
      } else if (outcome === 'empty') {
        sonuc.empty += 1
      } else {
        sonuc.moodsWritten += 1
      }
    } else {
      sonuc.errors += 1
      void systemLog({
        operation: 'mood_pkg',
        userId: uid,
        severity: 'warn',
        errorMessage: hataMetni(result.reason),
      })
    }
  }

  if (sonuc.errors > 0 && sonuc.moodsWritten === 0 && sonuc.skipped === 0 && sonuc.empty === 0) {
    throw new Error(`mood_pkg: ${sonuc.errors} mood'un hiçbiri üretilemedi`)
  }
  return sonuc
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
 * `mood_pkg_runner`'dan SONRA çalışmalı (paket taze olmalı) — bkz. `runMoodTuru`.
 */
export async function runMoodWeeklySync(userId?: string): Promise<MoodWeeklySyncResult> {
  const supabase = await createServiceClient()

  let candidates: Array<{ user_id: string; mood_key: string; exported_playlist_id: string }>
  try {
    if (userId) {
      /*
       * Kayan sıra (0342): senkron artık o kullanıcının mood'larıyla BİRLİKTE,
       * paketi tazelendiği anda çalışır. Tüm kullanıcıların adaylarını her
       * çağrıda çekmek 1000 kullanıcıda gereksiz yük olurdu.
       */
      const { data, error } = await supabase
        .from('mood_workspace')
        .select('user_id, mood_key, exported_playlist_id')
        .eq('user_id', userId)
        .eq('weekly_sync_enabled', true)
        .not('exported_playlist_id', 'is', null)
      if (error) throw error
      candidates = (data as typeof candidates | null) ?? []
    } else {
      const { data, error } = await supabase.rpc('get_mood_weekly_sync_candidates')
      if (error) throw error
      candidates = (data as typeof candidates | null) ?? []
    }
  } catch (err) {
    return { outcome: 'error', synced: 0, skipped: 0, errors: 0, error: hataMetni(err) }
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
      const res = await fetch(`https://api.spotify.com/v1/playlists/${playlistId}/items`, {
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
        const govde = await res.text().then((t) => t.slice(0, 160)).catch(() => '')
        void systemLog({
          operation: 'mood_weekly_sync',
          userId,
          severity: 'warn',
          errorMessage: `mood=${moodKey} Spotify PUT ${res.status}${govde ? ` — ${govde}` : ''}`,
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
        errorMessage: `mood=${moodKey}: ${hataMetni(err)}`,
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
              errorMessage: `year=${year}: ${hataMetni(coverErr)}`,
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
        errorMessage: hataMetni(err),
      })
    }
  }

  const outcome: YearPkgResult['outcome'] =
    errors > 0 && yearsWritten === 0 ? 'error' : errors > 0 ? 'partial' : yearsWritten === 0 ? 'empty' : 'success'

  return { outcome, usersChecked: userIds.length, yearsWritten, errors }
}

/**
 * Mood turu — kayan sıra (0342). Bir cron çağrısının gövdesi.
 *
 * KULLANICI BİRİMİ (sıradan alınan her kullanıcı için, bu sırayla):
 *   mood paketleri → o kullanıcının Spotify senkronu → yıllık paket.
 *   Senkron TAZE pakete göre çalışmalı (ters sırada dünün paketi yazılırdı).
 *
 * Her adımın hatası bir sonrakini bozmaz. Yetişemeyen kullanıcı bir sonraki
 * çağrıda sıranın başına geçer.
 *
 * @param force Davranış frenini atla ve aralığı yok say (denetim/ölçüm,
 *        `?force=1`). Normal cron `false` geçer.
 */
export async function runMoodTuru(force = false): Promise<{
  moodPkg: MoodPkgResult
  yearPkg: YearPkgResult
  weeklySync: MoodWeeklySyncResult
  budgetExhausted: boolean
}> {
  const turBaslangici = Date.now()
  /* Yeni kullanıcı alma sınırı. SQL yolunda bir kullanıcı ~5-10 sn; route `maxDuration` 300 sn. */
  const KULLANICI_ALMA_BUTCESI_MS = 120_000
  const KULLANICI_ESZAMANLILIK = 2

  const supabase = await createServiceClient()
  const moodPkg: MoodPkgResult = {
    outcome: 'empty', usersProcessed: 0, moodsWritten: 0, skipped: 0, empty: 0, errors: 0,
  }
  const weeklySync: MoodWeeklySyncResult = { outcome: 'empty', synced: 0, skipped: 0, errors: 0 }
  const yearPkg: YearPkgResult = { outcome: 'empty', usersChecked: 0, yearsWritten: 0, errors: 0 }

  const sira = await siraylaIsle('mood_pkg', {
    eszamanlilik: KULLANICI_ESZAMANLILIK,
    baslangic: turBaslangici,
    butceMs: KULLANICI_ALMA_BUTCESI_MS,
    zorla: force,
    isle: async (uid) => {
      const m = await kullanicininMoodlariniUret(supabase, uid, force)
      moodPkg.moodsWritten += m.moodsWritten
      moodPkg.skipped += m.skipped
      moodPkg.empty += m.empty
      moodPkg.errors += m.errors
      if (m.moodsWritten > 0) moodPkg.usersProcessed += 1

      // PLAN 1.3: senkrondan ÖNCE Spotify'da silinmiş listeleri ayır — yoksa
      // senkron görünmeyen (silinmiş) listeye şarkı yazmaya devam ederdi.
      try {
        await moodSpotifyDurumunuDogrula(uid)
      } catch (err) {
        void systemLog({
          operation: 'mood_spotify_dogrula',
          userId: uid,
          severity: 'warn',
          errorMessage: `doğrulama atlandı — senkron eski durumla sürüyor: ${hataMetni(err)}`,
        })
      }

      try {
        const w = await runMoodWeeklySync(uid)
        weeklySync.synced += w.synced
        weeklySync.skipped += w.skipped
        weeklySync.errors += w.errors
      } catch (err) {
        weeklySync.errors += 1
        void systemLog({
          operation: 'mood_weekly_sync',
          userId: uid,
          severity: 'error',
          errorMessage: `mood_weekly_sync başarısız — mood paketi etkilenmedi: ${hataMetni(err)}`,
        })
      }

      const y = await runYearPkg([uid])
      yearPkg.usersChecked += y.usersChecked
      yearPkg.yearsWritten += y.yearsWritten
      yearPkg.errors += y.errors
    },
  })

  moodPkg.errors += sira.hatali
  moodPkg.outcome =
    moodPkg.moodsWritten === 0 && moodPkg.errors > 0
      ? 'error'
      : moodPkg.errors > 0
        ? 'partial'
        : moodPkg.moodsWritten === 0
          ? 'empty'
          : 'success'
  weeklySync.outcome =
    weeklySync.synced === 0 && weeklySync.errors > 0 ? 'error' : weeklySync.errors > 0 ? 'partial' : weeklySync.synced === 0 ? 'empty' : 'success'
  yearPkg.outcome =
    yearPkg.errors > 0 && yearPkg.yearsWritten === 0 ? 'error' : yearPkg.errors > 0 ? 'partial' : yearPkg.yearsWritten === 0 ? 'empty' : 'success'

  return {
    moodPkg,
    weeklySync,
    yearPkg,
    budgetExhausted: sira.butceDoldu,
  }
}
