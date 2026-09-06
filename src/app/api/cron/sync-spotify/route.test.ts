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
})
