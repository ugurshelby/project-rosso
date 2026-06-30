// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { getAdminStats } from './stats'

// Thenable sorgu mock'u: zincirlenebilir, sonunda await edilebilir
function makeQuery(resolveWith: { data?: unknown; count?: number; error: null }) {
  const q: Record<string, unknown> = {
    then: (resolve: (v: unknown) => void) => resolve(resolveWith),
    not: () => q,
    is: () => q,
    order: () => q,
    limit: () => q,
    select: () => q,
    eq: () => q,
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
} = {}) {
  // Her tablo için özelleşmiş sorgular
  const trackCountQuery = makeQuery({ count: 100, data: null, error: null })
  const jobsQuery = makeQuery({ data: jobs, error: null })
  const runsQuery = makeQuery({ data: runs, error: null })
  const cooldownsQuery = makeQuery({ data: cooldowns, error: null })
  const playEventsQuery = makeQuery({ count: 5000, data: null, error: null })

  return {
    from: (table: string) => {
      if (table === 'export_jobs') return { select: () => jobsQuery }
      if (table === 'pipeline_runs') return { select: () => runsQuery }
      if (table === 'api_cooldowns') return { select: () => cooldownsQuery }
      if (table === 'play_events') return { select: () => playEventsQuery }
      if (table === 'tracks') return { select: () => trackCountQuery }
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
})
