// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@/lib/auth', () => ({
  getCurrentUser: vi.fn(async () => ({ id: 'user-123' })),
}))

const upsertMock = vi.fn(async (_row: Record<string, unknown>) => ({ error: null }))
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    from: () => ({ upsert: upsertMock }),
  })),
}))

vi.mock('@/lib/platform-auth', () => ({
  getAppOrigin: () => 'http://127.0.0.1:3847',
  oauthCookieOptions: () => ({ httpOnly: true, path: '/' }),
}))

import { GET } from './route'
import { NextRequest } from 'next/server'
import { decrypt } from '@/lib/crypto/token-cipher'

const originalFetch = global.fetch

describe('GET /api/yt-music/callback', () => {
  beforeEach(() => {
    upsertMock.mockClear()
    process.env.YOUTUBE_CLIENT_ID = 'test-client-id'
    process.env.YOUTUBE_CLIENT_SECRET = 'test-client-secret'
    process.env.TOKEN_ENCRYPTION_KEY = 'a'.repeat(32)
  })

  afterEach(() => {
    global.fetch = originalFetch
  })

  it('encrypts access_token and refresh_token before saving to DB', async () => {
    global.fetch = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        access_token: 'raw-access-token',
        refresh_token: 'raw-refresh-token',
        expires_in: 3600,
      }),
    })) as unknown as typeof fetch

    const req = new NextRequest(
      'http://127.0.0.1:3847/api/yt-music/callback?code=abc&state=xyz',
      { headers: { cookie: 'yt_oauth_state=xyz' } },
    )
    await GET(req)

    expect(upsertMock).toHaveBeenCalledTimes(1)
    const savedRow = upsertMock.mock.calls[0]?.[0]
    if (!savedRow) throw new Error('upsert not called with a row')

    // Düz metin DEĞİL — şifreli olmalı
    expect(savedRow.access_token).not.toBe('raw-access-token')
    expect(savedRow.refresh_token).not.toBe('raw-refresh-token')

    // Ve decrypt edilince orijinal değere dönmeli
    expect(decrypt(savedRow.access_token as string)).toBe('raw-access-token')
    expect(decrypt(savedRow.refresh_token as string)).toBe('raw-refresh-token')
  })

  it('leaves refresh_token as null when not returned (no encrypt call)', async () => {
    global.fetch = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        access_token: 'raw-access-token',
        expires_in: 3600,
      }),
    })) as unknown as typeof fetch

    const req = new NextRequest(
      'http://127.0.0.1:3847/api/yt-music/callback?code=abc&state=xyz',
      { headers: { cookie: 'yt_oauth_state=xyz' } },
    )
    await GET(req)

    expect(upsertMock).toHaveBeenCalledTimes(1)
    const savedRow = upsertMock.mock.calls[0]?.[0]
    if (!savedRow) throw new Error('upsert not called with a row')

    expect(savedRow.access_token).not.toBe('raw-access-token')
    expect(decrypt(savedRow.access_token as string)).toBe('raw-access-token')
    expect(savedRow.refresh_token).toBeNull()
  })
})
