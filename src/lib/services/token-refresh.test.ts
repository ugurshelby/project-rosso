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
