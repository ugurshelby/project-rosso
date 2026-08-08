import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'

interface PipelineRun {
  outcome: string
  created_at: string
}

/**
 * Bir cron türünün TAM durumu — panelin "hepsi tek tabloda" görünümü için
 * (plan 00, admin görünürlüğü v2).
 *
 * ⚠ Neden gerekli: panel yalnız **7 tür** izliyordu; canlıda `pipeline_runs`'ta
 * **22 tür** var (ölçüldü 2026-08-06). Görünmeyenler arasında 7 paket cron'u,
 * `recap_refresh`, `match_batch`, `account_purge` gibi kritik işler vardı —
 * biri ölse panelde hiçbir iz olmazdı.
 */
export interface CronDurumu {
  runType: string
  outcome: string
  createdAt: string
  /** Son koşumdan bu yana geçen saat — "ölü mü" kararı bunun üstüne kurulur. */
  saatOnce: number
  /** Son BAŞARISIZ turun hata mesajı (varsa) — panelde tıklamadan görünsün. */
  sonHata: string | null
}

export interface AdminStats {
  users: { total: number; todayCount: number }
  exports: { total: number; queued: number; processing: number; completed: number; failed: number }
  tracks: { total: number; withGenres: number; pending: number; failedAt: number }
  playEvents: { total: number }
  lastExportRun: PipelineRun | null
  lastEnrichmentRun: PipelineRun | null
  /**
   * API cooldown'ları. `active` = şu an bloklu (`blocked_until > now`).
   * Ayrım şart: panel eskiden hepsini "Aktif Kotalar" diye gösteriyordu ve
   * 2026-07-16'da yanlış teşhise yol açtı ("deezer cezalı" — ceza bitmişti,
   * iş çalışıyordu). `hit_count` = kaç kez 429 yendiği (Aşama D / D4).
   */
  cooldowns: Array<{
    provider: string
    blocked_until: string
    reason: string
    hit_count: number
    active: boolean
  }>
  /** Platform senkron cron'larının en son çalışma durumu (2026-07-03 — Faz 2-7). */
  platformSyncRuns: {
    spotifyRecentlyPlayed: PipelineRun | null
    playlistRefresh: PipelineRun | null
    nightlySync: PipelineRun | null
    ytmusicLiked: PipelineRun | null
    ytmusicHistory: PipelineRun | null
  }
  /**
   * TÜM cron türlerinin son durumu (plan 00 v2) — tazeden bayata sıralı.
   * `platformSyncRuns` seçki, bu liste **tam envanter**.
   */
  cronDurumlari: CronDurumu[]
  /** sync_rules tablosundaki (playlist otomatik senkron) kural sayıları. */
  syncRules: { total: number; enabled: number }
  /** Her kullanıcı-platform bağlantısının aktiflik durumu (admin görünürlüğü). */
  platformConnections: Array<{ platform: string; is_active: boolean }>
}

export async function getAdminStats(client: SupabaseClient): Promise<AdminStats> {
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)

  // Kullanıcılar
  const { data: usersData } = await client.auth.admin.listUsers({ perPage: 1000 })
  const allUsers = (usersData as { users: Array<{ id: string; created_at?: string }> } | null)?.users ?? []
  const todayCount = allUsers.filter(
    (u) => u.created_at && new Date(u.created_at) >= todayStart
  ).length

  // Export jobs
  const jobsResult = await client.from('export_jobs').select('status')
  const jobList = (jobsResult.data ?? []) as Array<{ status: string }>
  const exports = {
    total: jobList.length,
    queued: jobList.filter((j) => j.status === 'queued').length,
    processing: jobList.filter((j) => j.status === 'processing').length,
    completed: jobList.filter((j) => j.status === 'completed').length,
    failed: jobList.filter((j) => j.status === 'failed').length,
  }

  // Track sayımları — 4 ayrı count sorgusu
  const [totalRes, withGenresRes, pendingRes, failedRes] = await Promise.all([
    client.from('tracks').select('id', { count: 'exact', head: true }),
    client.from('tracks').select('id', { count: 'exact', head: true }).not('genres', 'is', null),
    client.from('tracks').select('id', { count: 'exact', head: true }).is('genres', null).is('genre_lookup_failed_at', null),
    client.from('tracks').select('id', { count: 'exact', head: true }).not('genre_lookup_failed_at', 'is', null),
  ])

  const tracks = {
    total: (totalRes.count ?? 0),
    withGenres: (withGenresRes.count ?? 0),
    pending: (pendingRes.count ?? 0),
    failedAt: (failedRes.count ?? 0),
  }

  // play_events
  const peRes = await client.from('play_events').select('id', { count: 'exact', head: true })
  const playEvents = { total: peRes.count ?? 0 }

  // Pipeline runs (son export + son enrichment + platform senkron cron'ları).
  //
  // ⚠ BUG'DI (Efendim panelde gördü 2026-07-27): eski `.limit(20)` son 20 kaydı
  // çekiyordu — ama isrc_backfill/enrichment/export HER 5 DAKİKADA çalışıyor,
  // yani son 20 kayıt neredeyse TAMAMEN bu 3 cron. SEYREK cron'lar
  // (spotify_recently_played saatte 1, playlist_refresh/nightly_sync günde 1-3)
  // 20'lik pencereye HİÇ girmiyordu → find() null → panel "hiç çalışma kaydı yok"
  // diyordu. Cron'lar ÇALIŞIYORDU (pipeline_runs'ta canlı kayıt var), panel
  // 20-satır penceresinde onları göremiyordu (§1.65 "limit kırpması" dersinin bir
  // çeşidi — sık olaylar seyrekleri boğuyor).
  //
  // Çözüm: yalnız İZLENEN run_type'ları filtrele (5-dakikalık cron'lar hariç
  // tutulmasa da, filtre + geniş limit her izlenenin son kaydını garanti eder).
  const TRACKED_RUN_TYPES = [
    'export', 'enrichment', 'spotify_recently_played', 'playlist_refresh',
    'nightly_sync', 'ytmusic_liked', 'ytmusic_history',
  ]
  const runsResult = await client
    .from('pipeline_runs')
    .select('run_type, outcome, created_at')
    .in('run_type', TRACKED_RUN_TYPES)
    .order('created_at', { ascending: false })
    .limit(400)
  const runList = (runsResult.data ?? []) as Array<{ run_type: string; outcome: string; created_at: string }>
  // runList created_at DESC sıralı → her run_type için ilk bulunan = en son kayıt.
  const lastExportRun = runList.find((r) => r.run_type === 'export') ?? null
  const lastEnrichmentRun = runList.find((r) => r.run_type === 'enrichment') ?? null
  const findRun = (runType: string): PipelineRun | null => runList.find((r) => r.run_type === runType) ?? null
  const platformSyncRuns = {
    spotifyRecentlyPlayed: findRun('spotify_recently_played'),
    playlistRefresh: findRun('playlist_refresh'),
    nightlySync: findRun('nightly_sync'),
    ytmusicLiked: findRun('ytmusic_liked'),
    ytmusicHistory: findRun('ytmusic_history'),
  }

  // ── TÜM cron türleri (plan 00 v2) ────────────────────────────────────────
  // Yukarıdaki `TRACKED_RUN_TYPES` bilinçli bir seçki; bu blok ise **hiçbir
  // türü dışarıda bırakmaz**. Ayrı sorgu: `.in()` filtresi olmadan geniş
  // pencere alıyoruz ki 5-dakikalık cron'lar (export/enrichment/isrc) seyrek
  // olanları boğmasın — aynı "limit kırpması" tuzağının bir çeşidi.
  //
  // Pencere 14 gün: daha eskisi "ölü" sayılır ve zaten listeye girmemeli.
  const tumRunsResult = await client
    .from('pipeline_runs')
    .select('run_type, outcome, created_at, error')
    .gte('created_at', new Date(Date.now() - 14 * 24 * 3600 * 1000).toISOString())
    .order('created_at', { ascending: false })
    .limit(5000)

  const tumRuns = (tumRunsResult.data ?? []) as Array<{
    run_type: string
    outcome: string
    created_at: string
    error: string | null
  }>

  // Her tür için EN SON kayıt (liste zaten created_at DESC) + son hata.
  const gorulen = new Map<string, CronDurumu>()
  for (const r of tumRuns) {
    if (!gorulen.has(r.run_type)) {
      gorulen.set(r.run_type, {
        runType: r.run_type,
        outcome: r.outcome,
        createdAt: r.created_at,
        saatOnce: (Date.now() - new Date(r.created_at).getTime()) / 3_600_000,
        sonHata: null,
      })
    }
    // Son hata ayrı aranır: en son tur başarılı olsa bile önceki hata
    // bilinmeli ("çalışıyor ama arada patlıyor" durumu görünsün).
    const kayit = gorulen.get(r.run_type)!
    if (kayit.sonHata === null && r.error) kayit.sonHata = r.error.slice(0, 200)
  }

  const cronDurumlari = [...gorulen.values()].sort((a, b) => a.saatOnce - b.saatOnce)

  // Cooldowns — aktif olanlar önce, sonra geçmişler (en yenisi üstte).
  const cooldownResult = await client
    .from('api_cooldowns')
    .select('provider, blocked_until, reason, hit_count')
    .order('blocked_until', { ascending: false })
  const cooldownRows = (cooldownResult.data ?? []) as Array<{
    provider: string
    blocked_until: string
    reason: string
    hit_count: number | null
  }>
  const now = Date.now()
  const cooldowns = cooldownRows
    .map((c) => ({
      provider: c.provider,
      blocked_until: c.blocked_until,
      reason: c.reason,
      hit_count: c.hit_count ?? 0,
      active: new Date(c.blocked_until).getTime() > now,
    }))
    .sort((a, b) => Number(b.active) - Number(a.active))

  // sync_rules (playlist otomatik senkron kuralları)
  const syncRulesResult = await client.from('sync_rules').select('enabled')
  const syncRulesRows = (syncRulesResult.data ?? []) as Array<{ enabled: boolean }>
  const syncRules = {
    total: syncRulesRows.length,
    enabled: syncRulesRows.filter((r) => r.enabled).length,
  }

  // platform_connections (her kullanıcı-platform bağlantısının durumu)
  const platformConnectionsResult = await client.from('platform_connections').select('platform, is_active')
  const platformConnections = (platformConnectionsResult.data ?? []) as Array<{ platform: string; is_active: boolean }>

  return {
    users: { total: allUsers.length, todayCount },
    exports,
    tracks,
    playEvents,
    lastExportRun,
    lastEnrichmentRun,
    cooldowns,
    platformSyncRuns,
    cronDurumlari,
    syncRules,
    platformConnections,
  }
}
