// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { getAdminStats } from './stats'

// Thenable sorgu mock'u: zincirlenebilir, sonunda await edilebilir
function makeQuery(resolveWith: { data?: unknown; count?: number; error: null }) {
  const q: Record<string, unknown> = {
    then: (resolve: (v: unknown) => void) => resolve(resolveWith),
    not: () => q,
    is: () => q,
    in: () => q,
    order: () => q,
    limit: () => q,
    select: () => q,
    eq: () => q,
    // `cronDurumlari` sorgusu tarih penceresi kullanıyor (son 14 gün).
    gte: () => q,
  }
  return q
}

function makeFakeClient({
  userCount = 3,
  jobs = [{ status: 'completed' }, { status: 'failed' }, { status: 'queued' }],
  runs = [
    { run_type: 'export', outcome: 'success', created_at: '2026-06-30T12:00:00Z' },
    { run_type: 'enrichment', outcome: 'success', created_at: '2026-06-30T12:05:00Z' },
  ],
  cooldowns = [] as Array<{ provider: string; blocked_until: string; reason: string }>,
  syncRulesRows = [] as Array<{ enabled: boolean }>,
  platformConnectionsRows = [] as Array<{ platform: string; is_active: boolean }>,
} = {}) {
  // Her tablo için özelleşmiş sorgular
  const trackCountQuery = makeQuery({ count: 100, data: null, error: null })
  const jobsQuery = makeQuery({ data: jobs, error: null })
  const runsQuery = makeQuery({ data: runs, error: null })
  const cooldownsQuery = makeQuery({ data: cooldowns, error: null })
  const playEventsQuery = makeQuery({ count: 5000, data: null, error: null })
  const syncRulesQuery = makeQuery({ data: syncRulesRows, error: null })
  const platformConnectionsQuery = makeQuery({ data: platformConnectionsRows, error: null })

  return {
    from: (table: string) => {
      if (table === 'export_jobs') return { select: () => jobsQuery }
      if (table === 'pipeline_runs') return { select: () => runsQuery }
      if (table === 'api_cooldowns') return { select: () => cooldownsQuery }
      if (table === 'play_events') return { select: () => playEventsQuery }
      if (table === 'tracks') return { select: () => trackCountQuery }
      if (table === 'sync_rules') return { select: () => syncRulesQuery }
      if (table === 'platform_connections') return { select: () => platformConnectionsQuery }
      return { select: () => makeQuery({ data: [], error: null }) }
    },
    auth: {
      admin: {
        listUsers: async () => ({
          data: {
            users: Array.from({ length: userCount }, (_, i) => ({
              id: `user-${i}`,
              email: `user${i}@example.com`,
              created_at: i === 0 ? new Date().toISOString() : '2026-01-01T00:00:00Z',
            })),
          },
          error: null,
        }),
      },
    },
  }
}

describe('getAdminStats', () => {
  it('toplam kullanıcı sayısını döner', async () => {
    const stats = await getAdminStats(makeFakeClient({ userCount: 5 }) as never)
    expect(stats.users.total).toBe(5)
  })

  it('bugün kayıt olan kullanıcıyı sayar', async () => {
    const stats = await getAdminStats(makeFakeClient({ userCount: 3 }) as never)
    expect(stats.users.todayCount).toBe(1)
  })

  it('export job sayımlarını döner', async () => {
    const stats = await getAdminStats(makeFakeClient() as never)
    expect(stats.exports.total).toBe(3)
    expect(stats.exports.failed).toBe(1)
    expect(stats.exports.queued).toBe(1)
  })

  it('cooldown dizisi döner (boşsa [])', async () => {
    const stats = await getAdminStats(makeFakeClient() as never)
    expect(Array.isArray(stats.cooldowns)).toBe(true)
    expect(stats.cooldowns).toHaveLength(0)
  })

  it('son pipeline_run satırlarını döner', async () => {
    const stats = await getAdminStats(makeFakeClient() as never)
    expect(stats.lastExportRun).not.toBeNull()
    expect(stats.lastExportRun?.outcome).toBe('success')
    expect(stats.lastEnrichmentRun).not.toBeNull()
    expect(stats.lastEnrichmentRun?.outcome).toBe('success')
  })

  it('platform senkron cron durumlarını (son çalışma) döner', async () => {
    const runs = [
      { run_type: 'spotify_recently_played', outcome: 'success', created_at: '2026-07-03T08:00:00Z' },
      { run_type: 'playlist_refresh', outcome: 'success', created_at: '2026-07-03T07:00:00Z' },
      { run_type: 'nightly_sync', outcome: 'blocked', created_at: '2026-07-03T02:00:00Z' },
      { run_type: 'ytmusic_liked', outcome: 'error', created_at: '2026-07-03T03:00:00Z' },
      { run_type: 'ytmusic_history', outcome: 'success', created_at: '2026-07-03T04:00:00Z' },
    ]
    const stats = await getAdminStats(makeFakeClient({ runs }) as never)
    expect(stats.platformSyncRuns.spotifyRecentlyPlayed?.outcome).toBe('success')
    expect(stats.platformSyncRuns.playlistRefresh?.outcome).toBe('success')
    expect(stats.platformSyncRuns.nightlySync?.outcome).toBe('blocked')
    expect(stats.platformSyncRuns.ytmusicLiked?.outcome).toBe('error')
    expect(stats.platformSyncRuns.ytmusicHistory?.outcome).toBe('success')
  })

  it('platform senkron cron\'u hiç çalışmamışsa null döner', async () => {
    const stats = await getAdminStats(makeFakeClient({ runs: [] }) as never)
    expect(stats.platformSyncRuns.spotifyRecentlyPlayed).toBeNull()
  })

  it('sync_rules sayımlarını döner', async () => {
    const stats = await getAdminStats(makeFakeClient() as never)
    expect(stats.syncRules).toEqual({ total: 0, enabled: 0 })
  })

  it('platform_connections durumlarını platform bazında döner', async () => {
    const stats = await getAdminStats(makeFakeClient() as never)
    expect(Array.isArray(stats.platformConnections)).toBe(true)
  })

  it('cronDurumlari SEÇKİ değil TAM envanter döner (plan 00 v2)', async () => {
    // ⚠ ÖLÇÜLDÜ (2026-08-06): panel 7 tür izliyordu, canlıda `pipeline_runs`
    // 22 tür taşıyor. Görünmeyenler arasında 7 paket cron'u, `recap_refresh`,
    // `match_batch`, `account_purge` vardı — biri ölse panelde iz kalmazdı.
    const simdi = new Date().toISOString()
    const stats = await getAdminStats(
      makeFakeClient({
        runs: [
          { run_type: 'period_pkg', outcome: 'success', created_at: simdi },
          { run_type: 'recap_refresh', outcome: 'error', created_at: simdi },
          { run_type: 'export', outcome: 'success', created_at: simdi },
        ],
      }) as never,
    )

    const turler = stats.cronDurumlari.map((c) => c.runType)
    // `TRACKED_RUN_TYPES` seçkisinde OLMAYAN türler de listede olmalı.
    expect(turler).toContain('period_pkg')
    expect(turler).toContain('recap_refresh')
    expect(turler).toContain('export')
  })

  it('cronDurumlari her tür için TEK satır döner (en son koşum)', async () => {
    const yeni = new Date().toISOString()
    const eski = new Date(Date.now() - 3 * 3_600_000).toISOString()
    const stats = await getAdminStats(
      makeFakeClient({
        runs: [
          { run_type: 'export', outcome: 'success', created_at: yeni },
          { run_type: 'export', outcome: 'error', created_at: eski },
        ],
      }) as never,
    )

    const exportSatirlari = stats.cronDurumlari.filter((c) => c.runType === 'export')
    expect(exportSatirlari).toHaveLength(1)
    // Liste created_at DESC geldiği için en YENİ kayıt alınmalı.
    expect(exportSatirlari[0]?.outcome).toBe('success')
  })
})
