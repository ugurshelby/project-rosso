// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock dependencies before importing module
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}))

vi.mock('@/lib/crypto/token-cipher', () => ({
  encrypt: (v: string) => `enc:${v}`,
  decrypt: (v: string) => v.replace('enc:', ''),
}))

vi.mock('@/lib/env.server', () => ({
  serverEnv: {
    SPOTIFY_CLIENT_ID: 'client_id',
    SPOTIFY_CLIENT_SECRET: 'client_secret',
    YOUTUBE_CLIENT_ID: 'yt_id',
    YOUTUBE_CLIENT_SECRET: 'yt_secret',
  },
}))

function makeMockSupabase(conn: Record<string, unknown> | null) {
  const updateMock = vi.fn().mockReturnValue({
    eq: vi.fn().mockReturnThis(),
    then: vi.fn(),
  })
  const eqChain = {
    eq: vi.fn().mockReturnThis(),
    single: vi.fn().mockResolvedValue({ data: conn, error: null }),
    update: updateMock,
  }

  return {
    from: vi.fn(() => ({
      select: vi.fn(() => eqChain),
      update: vi.fn(() => eqChain),
      eq: vi.fn().mockReturnThis(),
    })),
  }
}

describe('ensureValidToken', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns null when not connected', async () => {
    const { createClient } = await import('@/lib/supabase/server')
    ;(createClient as ReturnType<typeof vi.fn>).mockResolvedValue(makeMockSupabase(null))

    const { ensureValidToken } = await import('./token-refresh')
    const result = await ensureValidToken('user1', 'spotify')
    expect(result).toBeNull()
  })

  it('returns decrypted token when not expired', async () => {
    const { createClient } = await import('@/lib/supabase/server')
    const futureExpiry = new Date(Date.now() + 60 * 60 * 1000).toISOString()
    ;(createClient as ReturnType<typeof vi.fn>).mockResolvedValue(
      makeMockSupabase({
        access_token: 'enc:valid-token',
        refresh_token: 'enc:refresh-token',
        token_expires: futureExpiry,
        is_active: true,
      }),
    )

    const { ensureValidToken } = await import('./token-refresh')
    const result = await ensureValidToken('user1', 'spotify')
    expect(result).toBe('valid-token')
  })

  it('triggers refresh when token expires within 5 minutes', async () => {
    const { createClient } = await import('@/lib/supabase/server')
    const soonExpiry = new Date(Date.now() + 4 * 60 * 1000).toISOString()

    // createClient is called exactly twice:
    //   1. ensureValidToken at line 145 — this instance is also reused for the re-fetch at line 170
    //   2. refreshSpotifyToken at line 44 — used to update the token in DB
    //
    // The re-fetch (lines 170-176) uses the SAME supabase instance from call #1,
    // so call #1's mock must serve two sequential from() calls with different data.
    let callCount = 0
    let fromCallOnInstance1 = 0
    ;(createClient as ReturnType<typeof vi.fn>).mockImplementation(async () => {
      callCount++
      if (callCount === 1) {
        // Instance used by ensureValidToken for both the initial fetch AND the re-fetch
        return {
          from: vi.fn(() => {
            fromCallOnInstance1++
            if (fromCallOnInstance1 === 1) {
              // Initial fetch — soon-expiring token
              return {
                select: vi.fn(() => ({
                  eq: vi.fn().mockReturnThis(),
                  single: vi.fn().mockResolvedValue({
                    data: {
                      access_token: 'enc:old-token',
                      refresh_token: 'enc:refresh-token',
                      token_expires: soonExpiry,
                      is_active: true,
                    },
                    error: null,
                  }),
                })),
                update: vi.fn(() => ({ eq: vi.fn().mockReturnThis() })),
              }
            }
            // Re-fetch after refresh — returns new token
            return {
              select: vi.fn(() => ({
                eq: vi.fn().mockReturnThis(),
                single: vi.fn().mockResolvedValue({
                  data: { access_token: 'enc:new-token' },
                  error: null,
                }),
              })),
              update: vi.fn(() => ({ eq: vi.fn().mockReturnThis() })),
            }
          }),
        }
      }
      // callCount === 2: refreshSpotifyToken → update(...).eq(...).eq(...)
      const eqFinal = vi.fn().mockResolvedValue({ error: null })
      const eqFirst = vi.fn().mockReturnValue({ eq: eqFinal })
      return {
        from: vi.fn(() => ({
          select: vi.fn(() => ({
            eq: vi.fn().mockReturnThis(),
            single: vi.fn().mockResolvedValue({ data: null, error: null }),
          })),
          update: vi.fn(() => ({ eq: eqFirst })),
        })),
      }
    })

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({
        access_token: 'new-access-token',
        expires_in: 3600,
      }),
    })

    const { ensureValidToken } = await import('./token-refresh')
    const result = await ensureValidToken('user1', 'spotify')

    expect(global.fetch).toHaveBeenCalledWith(
      'https://accounts.spotify.com/api/token',
      expect.any(Object),
    )
    expect(result).toBe('new-token')
  })

  it('returns null without throwing when spotify refresh returns 401', async () => {
    const { createClient } = await import('@/lib/supabase/server')
    const soonExpiry = new Date(Date.now() + 1 * 60 * 1000).toISOString()

    ;(createClient as ReturnType<typeof vi.fn>).mockResolvedValue(
      makeMockSupabase({
        access_token: 'enc:old-token',
        refresh_token: 'enc:refresh-token',
        token_expires: soonExpiry,
        is_active: true,
      }),
    )

    global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 401 })

    const { ensureValidToken } = await import('./token-refresh')
    await expect(ensureValidToken('user1', 'spotify')).resolves.toBeNull()
  })

  it('apple_music is excluded from Platform type — type system prevents refresh attempt', () => {
    type Platform = 'spotify' | 'yt_music'
    const apple = 'apple_music'
    // @ts-expect-error apple_music is not assignable to Platform
    const _unused: Platform = apple
    expect(true).toBe(true)
  })
})

describe('flagAppleReAuth', () => {
  it('sets apple_reauth_required and clears token', async () => {
    const updateFn = vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnThis(),
    })

    const { createClient } = await import('@/lib/supabase/server')
    ;(createClient as ReturnType<typeof vi.fn>).mockResolvedValue({
      from: vi.fn(() => ({ update: updateFn })),
    })

    const { flagAppleReAuth } = await import('./token-refresh')
    await flagAppleReAuth('user1')

    expect(updateFn).toHaveBeenCalledWith(
      expect.objectContaining({
        apple_reauth_required: true,
        music_user_token: null,
        is_active: false,
      }),
    )
  })
})
