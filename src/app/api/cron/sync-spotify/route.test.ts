import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

vi.mock('@/lib/supabase/server', () => ({
  createServiceClient: vi.fn(),
}))

vi.mock('@/lib/services/spotify-sync-recently-played', () => ({
  syncRecentlyPlayed: vi.fn(),
}))

vi.mock('@/lib/services/user-packages-refresh', () => ({
  refreshUserCorePackages: vi.fn(),
}))

import { createServiceClient } from '@/lib/supabase/server'
import { syncRecentlyPlayed } from '@/lib/services/spotify-sync-recently-played'
import { refreshUserCorePackages } from '@/lib/services/user-packages-refresh'
import { POST } from './route'

describe('/api/cron/sync-spotify', () => {
  const originalEnv = process.env

  beforeEach(() => {
    vi.clearAllMocks()
    process.env = { ...originalEnv, CRON_SECRET: 'test-secret-123' }
  })

  it('returns 401 when Authorization header is missing', async () => {
    const req = new NextRequest('http://localhost:3847/api/cron/sync-spotify', {
      method: 'POST',
    })
    const res = await POST(req)
    expect(res.status).toBe(401)
    const data = await res.json()
    expect(data.error).toContain('Unauthorized')
  })

  it('returns 401 when Bearer token is incorrect', async () => {
    const req = new NextRequest('http://localhost:3847/api/cron/sync-spotify', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer wrong-secret',
      },
    })
    const res = await POST(req)
    expect(res.status).toBe(401)
  })

  it('returns 500 when neither CRON_SECRET nor WORKER_SHARED_SECRET is set', async () => {
    delete process.env.CRON_SECRET
    delete process.env.WORKER_SHARED_SECRET
    const req = new NextRequest('http://localhost:3847/api/cron/sync-spotify', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer test-secret-123',
      },
    })
    const res = await POST(req)
    expect(res.status).toBe(500)
    const data = await res.json()
    expect(data.error).toContain('CRON_SECRET missing')
  })

  it('successfully syncs active connections with valid secret', async () => {
    const mockSupabase = {
      from: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            not: vi.fn().mockResolvedValue({
              data: [
                { user_id: 'user-1', updated_at: '2026-09-01T00:00:00Z' },
                { user_id: 'user-2', updated_at: '2026-09-01T00:00:00Z' },
              ],
              error: null,
            }),
          }),
        }),
      }),
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.mocked(createServiceClient).mockResolvedValue(mockSupabase as any)
    vi.mocked(syncRecentlyPlayed)
      .mockResolvedValueOnce({
        outcome: 'success',
        eventsWritten: 12,
        latestPlayedAt: '2026-09-06T18:00:00Z',
      })
      .mockResolvedValueOnce({
        outcome: 'success',
        eventsWritten: 5,
        latestPlayedAt: '2026-09-06T19:00:00Z',
      })

    const req = new NextRequest('http://localhost:3847/api/cron/sync-spotify', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer test-secret-123',
      },
    })

    const res = await POST(req)
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.ok).toBe(true)
    expect(json.usersProcessed).toBe(2)
    expect(json.totalEventsWritten).toBe(17)
    expect(syncRecentlyPlayed).toHaveBeenCalledTimes(2)
  })

  it('skips test users and inactive connections during cron sync', async () => {
    const mockSupabase = {
      from: vi.fn().mockImplementation((table: string) => {
        if (table === 'platform_connections') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                not: vi.fn().mockResolvedValue({
                  data: [
                    { user_id: 'organic-1', is_active: true },
                    { user_id: 'test-user-2', is_active: true },
                    { user_id: 'inactive-3', is_active: false },
                  ],
                  error: null,
                }),
              }),
            }),
          }
        }
        return {
          select: vi.fn().mockReturnValue({
            in: vi.fn().mockResolvedValue({
              data: [
                { user_id: 'organic-1' },
              ],
              error: null,
            }),
          }),
        }
      }),
      auth: {
        admin: {
          getUserById: vi.fn().mockImplementation(async (uid: string) => {
            if (uid === 'test-user-2') {
              return { data: { user: { email: 'mock@rosso-test.local', user_metadata: { is_test: true } } } }
            }
            return { data: { user: { email: 'organic@example.com', user_metadata: {} } } }
          }),
        },
      },
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.mocked(createServiceClient).mockResolvedValue(mockSupabase as any)
    vi.mocked(syncRecentlyPlayed).mockResolvedValue({
      outcome: 'success',
      eventsWritten: 4,
      latestPlayedAt: '2026-09-11T12:00:00Z',
    })

    const req = new NextRequest('http://localhost:3847/api/cron/sync-spotify', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer test-secret-123',
      },
    })

    const res = await POST(req)
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.ok).toBe(true)
    expect(json.usersProcessed).toBe(1)
    expect(syncRecentlyPlayed).toHaveBeenCalledTimes(1)
    expect(syncRecentlyPlayed).toHaveBeenCalledWith('organic-1', { force: true })
  })

  it('429 yalnız AYNI app’in kullanıcılarını atlar, BYOC kullanıcısı devam eder', async () => {
    process.env.SPOTIFY_CLIENT_ID = 'shared-id'
    const mockSupabase = {
      from: vi.fn().mockImplementation((table: string) => {
        if (table === 'platform_connections') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                not: vi.fn().mockResolvedValue({
                  data: [
                    { user_id: 'a', is_active: true, oauth_client_id: null, last_synced_at: '2026-09-23T01:00:00Z' },
                    { user_id: 'b', is_active: true, oauth_client_id: 'shared-id', last_synced_at: '2026-09-23T02:00:00Z' },
                    { user_id: 'c', is_active: true, oauth_client_id: 'byoc-c', last_synced_at: '2026-09-23T03:00:00Z' },
                  ],
                  error: null,
                }),
              }),
            }),
          }
        }
        return { select: vi.fn().mockReturnValue({ in: vi.fn().mockResolvedValue({ data: [], error: null }) }) }
      }),
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.mocked(createServiceClient).mockResolvedValue(mockSupabase as any)
    vi.mocked(syncRecentlyPlayed).mockImplementation(async (uid: string) =>
      uid === 'a'
        ? { outcome: 'rate_limited', eventsWritten: 0, latestPlayedAt: null }
        : { outcome: 'success', eventsWritten: 3, latestPlayedAt: null },
    )

    const req = new NextRequest('http://localhost:3847/api/cron/sync-spotify', {
      method: 'POST',
      headers: { Authorization: 'Bearer test-secret-123' },
    })
    const json = await (await POST(req)).json()

    // a (paylaşılan, NULL) 429 aldı → b (paylaşılan) atlandı; c (kendi app'i) çalıştı.
    expect(vi.mocked(syncRecentlyPlayed).mock.calls.map((c) => c[0])).toEqual(['a', 'c'])
    expect(json.totalEventsWritten).toBe(3)
  })

  it('en uzun süredir senkronlanmayan kullanıcı önce işlenir', async () => {
    const mockSupabase = {
      from: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            not: vi.fn().mockResolvedValue({
              data: [
                { user_id: 'yeni', is_active: true, last_synced_at: '2026-09-23T10:00:00Z' },
                { user_id: 'hic', is_active: true, last_synced_at: null },
                { user_id: 'eski', is_active: true, last_synced_at: '2026-09-20T10:00:00Z' },
              ],
              error: null,
            }),
          }),
        }),
      }),
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.mocked(createServiceClient).mockResolvedValue(mockSupabase as any)
    vi.mocked(syncRecentlyPlayed).mockResolvedValue({ outcome: 'success', eventsWritten: 0, latestPlayedAt: null })

    const req = new NextRequest('http://localhost:3847/api/cron/sync-spotify', {
      method: 'POST',
      headers: { Authorization: 'Bearer test-secret-123' },
    })
    await POST(req)
    expect(vi.mocked(syncRecentlyPlayed).mock.calls.map((c) => c[0])).toEqual(['hic', 'eski', 'yeni'])
  })
})
