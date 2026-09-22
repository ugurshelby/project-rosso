import 'server-only'
import { createServiceClient } from '@/lib/supabase/server'
import { ensureValidToken } from '@/lib/services/token-refresh'
import { systemLog } from '@/lib/observability/logger'
import { curateMoodPlaylistWithAi, validateAiSelection } from '@/lib/ai/gemini-client'
import { buildMoodAiContext, ADAY_HAVUZU_BOYUTU } from '@/lib/ai/mood-ai-context'
import { runCatalogEnrichment, type CatalogEnrichmentResult } from '@/lib/ai/catalog-enrichment'
import { runUserIntelligence, type UserIntelligenceResult } from '@/lib/ai/user-intelligence'
import { kuratorNotunuKaydet, runEditorial, type EditorialResult } from '@/lib/ai/editorial'
import { havuzlaCalistir } from '@/lib/ai/concurrency'
// enerjiEgrisiUygula: 0334'te devre dışı (bkz. aşağıdaki gerekçe). Modül duruyor.
import { MOOD_MIN_TRACKS, MOOD_TRACK_LIMIT, type MoodKey } from '@/lib/analytics/mood'
import {
  aiNegatifOrnekleri,
  aiPozitifOrnekSirasi,
  gecerliMoodEtiketi,
  type MoodEtiketi,
} from '@/lib/analytics/mood-etiket'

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
  /** AI kürasyonuyla üretilen paket sayısı (geri kalanı SQL fallback). */
  aiCurated: number
  error?: string
}

type ServiceClient = Awaited<ReturnType<typeof createServiceClient>>

/**
 * Eşzamanlılık sınırı — aynı anda kaç mood AI'a gidebilir.
 *
 * 🔴 ÖLÇÜLDÜ (2026-09-19): 12 mood `Promise.allSettled` ile AYNI ANDA
 * gönderiliyordu ve Vertex bir çağrıyı **429 RESOURCE_EXHAUSTED** ile
 * reddetti (`ai_generation_logs`'ta kayıtlı). O mood sessizce SQL fallback'ine
 * düştü — yani kullanıcı bir şey kaybetmedi ama kürasyon kalitesi düştü ve
 * daha kötüsü: her 429 devre kesici sayacını (günde 8 hata) artırıyor.
 * Arka arkaya birkaç tur böyle giderse AI kendini gereksiz yere kapatırdı.
 *
 * `rosso-ai-integration.md` revizyon §3B zaten bunu söylüyor:
 * *"concurrency = 3"*. Değer oradan alındı.
 */
const AI_ESZAMANLILIK = 3

/* `havuzlaCalistir` ayrı dosyada (`@/lib/ai/concurrency`) — saf mantık,
 * test edilebilir olsun diye. Bkz. o dosyanın başındaki 429 ölçümü. */

/**
 * Tek bir mood'u üretir: önce AI kürasyonu dener, olmazsa SQL'e düşer.
 *
 * 🔴 AI ASLA ZORUNLU DEĞİL (Efendim, 2026-09-18): `curateMoodPlaylistWithAi`
 * key yoksa / kota dolduysa / hata aldıysa `null` döner ve bu fonksiyon
 * sessizce `build_mood_pkg` (mevcut SQL yolu) ile devam eder. Kullanıcı
 * açısından tek fark listenin ne kadar "ince ayarlı" olduğudur.
 *
 * @param aiSonTarih Bu zamandan (epoch ms) sonra YENİ bir AI çağrısı
 *        başlatılmaz; mood doğrudan SQL yoluna düşer. Bkz. `AI_BASLATMA_PENCERESI_MS`.
 * @returns 'ai' | 'sql' | 'empty' — hangi yolla üretildiği (veya veri yok).
 */
async function buildSingleMood(
  supabase: ServiceClient,
  userId: string,
  moodKey: MoodKey,
  aiSonTarih?: number,
): Promise<'ai' | 'sql' | 'empty'> {
  // Süre bütçesi dolduysa AI'a hiç girme — SQL yolu ~1 sn, AI ~7-30 sn.
  if (aiSonTarih !== undefined && Date.now() >= aiSonTarih) {
    return sqlIleUret(supabase, userId, moodKey)
  }

  // ── AI yolu ────────────────────────────────────────────────────────────
  try {
    const { data: havuz, error: havuzErr } = await supabase.rpc('mood_playlist', {
      p_user_id: userId,
      p_mood_key: moodKey,
      p_limit: ADAY_HAVUZU_BOYUTU,
    })
    if (havuzErr) throw havuzErr

    const adaylar = (havuz as Array<{
      track_id: string | null
      title: string | null
      artist_name: string | null
      play_count: number | string | null
    }> | null) ?? []

    if (adaylar.length > 0) {
      const [{ data: wsRow }, { data: pkgRow }, { data: etiketSatirlari }] = await Promise.all([
        supabase
          .from('mood_workspace')
          .select('hidden_track_ids, approved_track_ids')
          .eq('user_id', userId)
          .eq('mood_key', moodKey)
          .maybeSingle(),
        supabase.from('mood_pkg').select('payload').eq('user_id', userId).eq('mood_key', moodKey).maybeSingle(),
        // Uygunluk etiketleri (migration 0338). Okunamazsa boş: etiketsiz yol
        // bugünkü davranışın aynısı.
        supabase.from('mood_track_feedback').select('track_id, etiket').eq('user_id', userId).eq('mood_key', moodKey),
      ])

      const ws = wsRow as { hidden_track_ids?: string[]; approved_track_ids?: string[] } | null
      // HARD RULE listesi: bütün gizlenenler (etiketli ya da değil) —
      // `validateAiSelection` bunu kullanır, hiçbiri listeye giremez.
      const hiddenTrackIds = ws?.hidden_track_ids ?? []
      const etiketler = new Map<string, MoodEtiketi>()
      for (const s of (etiketSatirlari ?? []) as Array<{ track_id: string; etiket: string }>) {
        if (gecerliMoodEtiketi(s.etiket)) etiketler.set(s.track_id, s.etiket)
      }
      /*
       * 🔴 0338: modele gösterilen NEGATİF örnekler "Uygun, sevmedim"i İÇERMEZ.
       * O parça listeye AİT; yalnız kullanıcının zevkine uymuyor. Negatif
       * örnek yapılsaydı model "bu türden parça seçme" diye yanlış ders
       * çıkarırdı. Parça yine de seçilemez — yukarıdaki hard rule listesinde.
       */
      const ornekGizlenenler = aiNegatifOrnekleri(hiddenTrackIds, etiketler)
      // Kullanıcının temizlik turunda BIRAKTIĞI parçalar (migration 0326) —
      // prompt'ta pozitif örnek olarak kullanılır. Açık etiketler (çok sevdim,
      // uygun) öne: örnek listesi kırpıldığında önce onlar modele ulaşır.
      const approvedTrackIds = aiPozitifOrnekSirasi(ws?.approved_track_ids ?? [], etiketler)
      const previousTrackIds = (((pkgRow as { payload?: Array<{ track_id?: string }> } | null)?.payload ?? [])
        .map((t) => t.track_id)
        .filter((x): x is string => Boolean(x)))

      const context = await buildMoodAiContext({
        supabase,
        userId,
        moodKey,
        candidates: adaylar,
        hiddenTrackIds: ornekGizlenenler,
        approvedTrackIds,
        previousTrackIds,
        targetCount: MOOD_TRACK_LIMIT,
      })

      if (context) {
        const aiResult = await curateMoodPlaylistWithAi(context)
        if (aiResult) {
          // 1. bariyer (TS): halüsinasyon + hard rule temizliği.
          // ⚠ `MOOD_MIN_TRACKS`: tamamlama artık 50'ye DEĞİL tabana kadar —
          // modelin "burada yalnız 30 parça uyuyor" kararı iptal edilmiyor.
          const temiz = validateAiSelection(
            aiResult.selectedTrackIds,
            context.candidates,
            hiddenTrackIds,
            MOOD_TRACK_LIMIT,
            MOOD_MIN_TRACKS,
          )
          if (temiz.length > 0) {
            /*
             * 🔴 ENERJİ EĞRİSİ KALDIRILDI (2026-09-21, Efendim'in talimatı):
             * *"mood listeleri oluşturulduktan sonra her zaman en çok
             * dinlenenden en az dinlenene doğru sıralansın kendi içinde"*
             *
             * §5.6'nın ısınma → zirve → dingin kapanış dizisi bununla
             * ÇELİŞİYOR; ikisi aynı anda mümkün değil ve talimat kazandı.
             * Sıraya artık `save_mood_pkg_payload` karar veriyor
             * (migration 0334: `ORDER BY play_count DESC, ord`) — yani
             * sıralama tek bir yerde, SQL'de yaşıyor. AI'ın işi hangi
             * parçaların GİRECEĞİNE karar vermek; sırayı belirlemek değil.
             *
             * `enerji-egrisi.ts` ve testleri bilinçli olarak SİLİNMEDİ:
             * ileride "dizi modu" bir kullanıcı seçeneği olarak geri
             * gelebilir, o gün sıfırdan yazılmasın.
             */
            const sirali = temiz
            // 2. bariyer (SQL): hidden_track_ids YENİDEN filtrelenir.
            const { data: yazildi } = await supabase.rpc('save_mood_pkg_payload', {
              p_user_id: userId,
              p_mood_key: moodKey,
              p_track_ids: sirali,
            })
            if (yazildi === true) {
              // Liner Notes: not listeyle birlikte değişir (yoksa eskisi silinir).
              await kuratorNotunuKaydet(supabase, userId, moodKey, aiResult.curatorNote ?? null, sirali)
              return 'ai'
            }
          }
        }
      }
    }
  } catch (err) {
    // AI yolundaki HİÇBİR hata turu bozmaz — sessizce SQL'e düşülür.
    void systemLog({
      operation: 'mood_ai_curation',
      userId,
      severity: 'warn',
      errorMessage: `mood=${moodKey} AI yolu atlandı: ${err instanceof Error ? err.message : String(err)}`,
    })
  }

  return sqlIleUret(supabase, userId, moodKey)
}

/** SQL fallback (mevcut `build_mood_pkg` yolu, değişmedi). */
async function sqlIleUret(
  supabase: ServiceClient,
  userId: string,
  moodKey: MoodKey,
): Promise<'sql' | 'empty'> {
  const { data, error } = await supabase.rpc('build_mood_pkg', {
    p_user_id: userId,
    p_mood_key: moodKey,
  })
  if (error) throw error
  if (data === false) return 'empty'
  // SQL listesi değişti → AI'ın eski liste için yazdığı küratör notu artık geçersiz.
  await kuratorNotunuKaydet(supabase, userId, moodKey, null)
  return 'sql'
}

/** Bayat paketi olan kullanıcılar için `build_mood_pkg` çağırır (10 mood). */
export async function runMoodPkg(force = false, aiSonTarih?: number): Promise<MoodPkgResult> {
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
      aiCurated: 0,
      error: err instanceof Error ? err.message : String(err),
    }
  }

  if (userIds.length === 0) {
    return { outcome: 'empty', usersProcessed: 0, moodsWritten: 0, skipped: 0, empty: 0, errors: 0, aiCurated: 0 }
  }

  let processed = 0
  let moodsWritten = 0
  let skipped = 0
  let emptyMoods = 0
  let errors = 0
  let aiCurated = 0

  for (const uid of userIds) {
    /*
     * Katman B davranış metrikleri (§4.1, migration 0315) — SAF SQL, AI YOK,
     * maliyet sıfır. Mood kürasyonundan ÖNCE çalışır ki AI context'i taze
     * metrikleri okusun. Hatası turu bozmaz: metrikler eskir, o kadar.
     */
    try {
      await supabase.rpc('compute_user_music_metrics', { p_user_id: uid })
    } catch (err) {
      void systemLog({
        operation: 'user_music_metrics',
        userId: uid,
        severity: 'warn',
        errorMessage: err instanceof Error ? err.message : String(err),
      })
    }

    // ⚠ Mood-içi paralelleştirme SINIRLI: 12 mood aynı anda değil, en fazla
    // `AI_ESZAMANLILIK` kadar (Vertex 429'u ölçüldü — bkz. sabitin yorumu).
    // Kullanıcılar ARASI sıralılık bilinçli korunuyor (hata izolasyonu).
    let userHadWrite = false
    const results = await havuzlaCalistir(
      MOOD_KEYS,
      AI_ESZAMANLILIK,
      async (moodKey) => {
        /*
         * DAVRANIŞ FRENİ (Efendim, 2026-09-18 §4): kullanıcı bu mood'da
         * hiçbir şey yapmadıysa (şarkı çıkarmadı, yeni dinleme yok) ve
         * paket 7 günden yeniyse — NE AI NE SQL çalışır, pakete hiç
         * dokunulmaz. Hem gereksiz kaymayı hem Gemini kotasını korur.
         * (Eski `STALE_AFTER_HOURS=20` kullanıcı-seviyesi kontrolünün
         * yerini aldı; artık mood-bazlı ve davranış-bazlı.)
         */
        if (!force) {
          const { data: gerekli } = await supabase.rpc('mood_needs_ai_recuration', {
            p_user_id: uid,
            p_mood_key: moodKey,
          })
          if (gerekli === false) return { moodKey, outcome: 'skipped' as const }
        }

        const outcome = await buildSingleMood(supabase, uid, moodKey as MoodKey, aiSonTarih)
        return { moodKey, outcome }
      },
    )

    for (const result of results) {
      if (result.status === 'fulfilled') {
        const { outcome } = result.value
        if (outcome === 'skipped') {
          skipped += 1
        } else if (outcome === 'empty') {
          emptyMoods += 1
        } else {
          moodsWritten += 1
          userHadWrite = true
          if (outcome === 'ai') aiCurated += 1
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

  return { outcome, usersProcessed: processed, moodsWritten, skipped, empty: emptyMoods, errors, aiCurated }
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
/**
 * @param force Davranış frenini (`mood_needs_ai_recuration`) atla ve 12 mood'u
 *        koşulsuz yeniden üret. YALNIZ denetim/ölçüm için: normal cron turu
 *        `false` geçer, yoksa her gün 12 mood boşuna AI kotası yer.
 *        🔴 Neden gerekti (2026-09-20): kalite ölçümü için aynı turu üst üste
 *        çalıştırmak gerekiyordu, ama ilk tur paketleri tazelediği için
 *        ikincisi 12 mood'u da "gerek yok" diye atlıyordu ve ölçüm yapılamıyordu.
 */
export async function runMoodPkgAndSync(force = false): Promise<{
  moodPkg: MoodPkgResult
  weeklySync: MoodWeeklySyncResult | null
  yearPkg: YearPkgResult | null
  userIntelligence: UserIntelligenceResult | null
  catalogEnrichment: CatalogEnrichmentResult | null
  editorial: EditorialResult | null
}> {
  /*
   * Tur saati. `/api/cron/mood-pkg` route'unun `maxDuration` değeri 60 sn;
   * kullanıcıya dokunan adımlar bittikten sonra katalog zenginleştirmesine
   * yalnız GERÇEKTEN kalan süre verilir. Yoksa tur ortasından kesilir ve bu
   * hata sessiz kalır (mood paketi zaten yazılmış olurdu).
   */
  const turBaslangici = Date.now()
  /*
   * 55_000 → 280_000 (2026-09-20). Route `maxDuration` 60 → 300 sn oldu;
   * gerekçe o dosyanın başındaki ölçümde. 280, 300'ün altında güvenlik payı.
   */
  const CRON_BUTCESI_MS = 280_000

  /*
   * 🔴 MOOD DÖNGÜSÜNÜN KENDİ SÜRE BÜTÇESİ (2026-09-19 gözden geçirmesinde eklendi).
   *
   * ÖLÇÜLDÜ: tek bir turda bir Vertex çağrısı 30 sn zaman aşımına, bir diğeri
   * 429'a düştü ve tur 71 sn sürdü — route `maxDuration` 60 sn. Vercel'de bu,
   * turun ORTASINDAN kesilmesi demek: kalan mood'lar güncellenmez ve ondan
   * sonra gelen Spotify senkronu (`runMoodWeeklySync`) o gün HİÇ çalışmaz.
   * Hata da görünmez olur, çünkü yazılmış mood'lar yerinde durur.
   *
   * Bu pencere dolduktan sonra YENİ AI çağrısı başlatılmaz; kalan mood'lar
   * SQL yoluna (~1 sn) düşer. Değer: bütçe (55) − bir mood'un en kötü süresi
   * (~2 sn hazırlık + 18 sn toplam + ≤3 sn SDK geri çekilmesi ≈ 23, bkz.
   * `gemini-client.ts::TOPLAM_SURE_MS`) − senkron/yıllık payı (~4) ≈ 28 sn.
   *
   * ÖLÇÜM (aynı gün): `mood-v1` ile çağrı ~7 sn sürüyor, pencereye yalnız 3
   * dalga sığıyordu → aktif kullanıcıda her gün aynı 3 mood AI'sız kalıyordu.
   * `mood-v2-indeks` ile çağrı ~2 sn; 12 mood'un AI kısmı ~12 sn'de bitiyor,
   * pencerenin yarısından az. Vertex yavaşlarsa kalite değil süre korunur.
   *
   * 🔴 28_000 → 150_000 (2026-09-20 kalite denetimi, ÖLÇÜMLE).
   * `mood-v4-semantik` prompt'u çağrıyı 2,5 → 5,0 sn'ye çıkardı (en kötü
   * 10,4 sn). 28 sn'lik pencerede 12 mood'un yalnız 6'sı AI aldı; kalan 6
   * SESSİZCE SQL'e düştü. Yani pencere, kalite tavanı hâline gelmişti.
   * Route `maxDuration` 300 sn olduğu için pencere de büyüyebiliyor:
   * 150 sn, en kötü durumda (12 mood × 10,4 sn ÷ eşzamanlılık 3 ≈ 42 sn)
   * üç kat pay bırakır ve senkron/yıllık/editoryal adımlarına 130 sn kalır.
   */
  const AI_BASLATMA_PENCERESI_MS = 150_000

  const moodPkg = await runMoodPkg(force, turBaslangici + AI_BASLATMA_PENCERESI_MS)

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

  /*
   * KATALOG ZENGİNLEŞTİRME — turun EN SONU, bilinçli.
   * Kullanıcıya dokunan hiçbir iş (mood paketi, Spotify senkronu, yıllıklar)
   * bunu beklemez; artakalan bütçeyle çalışır. Kendi günlük kota sayacı var
   * (`catalog_enrichment`), mood kotasını YEMEZ.
   */
  /*
   * KATMAN B SEMANTİK PROFİL (§4.2) — ayda 1, kullanıcı başına.
   * Deterministik metrikler zaten yukarıda her turda hesaplandı; burası
   * yalnız onların üzerine yorum ekler. Çoğu turda no-op.
   */
  let userIntelligence: UserIntelligenceResult | null = null
  try {
    const supabase = await createServiceClient()
    const { data } = await supabase.rpc('recap_real_user_ids')
    const userIds = Array.from(new Set((data as string[] | null)?.filter(Boolean) ?? [])).sort()
    userIntelligence = await runUserIntelligence(userIds, CRON_BUTCESI_MS - (Date.now() - turBaslangici))
  } catch (err) {
    void systemLog({
      operation: 'user_music_intelligence',
      severity: 'warn',
      errorMessage: `semantik profil basarisiz — tur etkilenmedi: ${err instanceof Error ? err.message : String(err)}`,
    })
  }

  /*
   * KATMAN D EDİTORYAL (§6) — Recap karakteri + Journey yıl notları.
   * Hash kapılı: girdi değişmediyse model çağrılmaz; geçmiş Recap'ler günde en
   * fazla birkaç çağrıyla kademeli tamamlanır. Katalog zenginleştirmesinden ÖNCE,
   * çünkü kullanıcıya doğrudan görünür. Pencere en fazla 40 sn ve bütçenin son 6 sn'sini
   * ASLA yemez: çağrı süresi kalan bütçeden türetilir, tur 60 sn sınırına dayanmaz.
   */
  let editorial: EditorialResult | null = null
  try {
    const supabase = await createServiceClient()
    const { data } = await supabase.rpc('recap_real_user_ids')
    const userIds = Array.from(new Set((data as string[] | null)?.filter(Boolean) ?? [])).sort()
    const kalan = CRON_BUTCESI_MS - (Date.now() - turBaslangici)
    editorial = await runEditorial(userIds, Math.min(kalan - 6_000, 40_000))
  } catch (err) {
    void systemLog({
      operation: 'editorial',
      severity: 'warn',
      errorMessage: `editoryal tur basarisiz — tur etkilenmedi: ${err instanceof Error ? err.message : String(err)}`,
    })
  }

  let catalogEnrichment: CatalogEnrichmentResult | null = null
  try {
    catalogEnrichment = await runCatalogEnrichment(CRON_BUTCESI_MS - (Date.now() - turBaslangici))
  } catch (err) {
    void systemLog({
      operation: 'catalog_enrichment',
      severity: 'warn',
      errorMessage: `katalog zenginlestirme basarisiz — tur etkilenmedi: ${err instanceof Error ? err.message : String(err)}`,
    })
  }

  /*
   * LOG SAKLAMA — `ai_generation_logs` sınırsız büyürse bir gün YAZMA hatası
   * verir ve bu sessizce AI turunu bozar (Supabase free tier disk sınırı).
   * Günde bir kez, 90 günden eskiyi siler; hatası hiçbir şeyi etkilemez.
   */
  try {
    const supabase = await createServiceClient()
    await supabase.rpc('ai_generation_logs_temizle', { p_gun: 90 })
  } catch {
    /* temizlik ikincil — turu bozmaz */
  }

  return { moodPkg, weeklySync, yearPkg, userIntelligence, catalogEnrichment, editorial }
}
