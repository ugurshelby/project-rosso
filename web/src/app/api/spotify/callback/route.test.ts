// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const AUTH_USER = { id: 'user-123', email: 'uye@ornek.com' }

const {
  afterCallbacks,
  afterMock,
  serviceUpsertMock,
  userUpsertMock,
  createClientMock,
  createServiceClientMock,
  systemLogMock,
  triggerSmartSyncIfNeededMock,
  recordSpotifyAccessMock,
  spotifyKimlikCakismasiMock,
} = vi.hoisted(() => {
  const afterCallbacks: Array<() => unknown> = []
  const serviceUpsertMock = vi.fn<
    (row: Record<string, unknown>) => Promise<{ error: { code?: string; message: string } | null }>
  >(async () => ({ error: null }))
  const userUpsertMock = vi.fn<
    (row: Record<string, unknown>) => Promise<{ error: { code?: string; message: string } | null }>
  >(async () => ({ error: null }))
  return {
    afterCallbacks,
    afterMock: vi.fn((cb: () => unknown) => {
      afterCallbacks.push(cb)
    }),
    serviceUpsertMock,
    userUpsertMock,
    createClientMock: vi.fn(async () => ({
      from: () => ({ upsert: userUpsertMock }),
    })),
    createServiceClientMock: vi.fn(async () => ({
      from: () => ({ upsert: serviceUpsertMock }),
    })),
    systemLogMock: vi.fn(async () => {}),
    triggerSmartSyncIfNeededMock: vi.fn(async () => null),
    recordSpotifyAccessMock: vi.fn(async () => {}),
    spotifyKimlikCakismasiMock: vi.fn(async () => []),
  }
})

vi.mock('next/server', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next/server')>()
  return {
    ...actual,
    after: afterMock,
  }
})

vi.mock('@/lib/auth', () => ({
  getCurrentUser: vi.fn(async () => AUTH_USER),
}))

vi.mock('@/lib/supabase/server', () => ({
  createClient: createClientMock,
  createServiceClient: createServiceClientMock,
}))

vi.mock('@/lib/observability/logger', () => ({
  systemLog: systemLogMock,
}))

vi.mock('@/lib/services/spotify-sync-recently-played', () => ({
  triggerSmartSyncIfNeeded: triggerSmartSyncIfNeededMock,
}))

vi.mock('@/lib/spotify/allowlist', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/spotify/allowlist')>()
  return {
    ...actual,
    recordSpotifyAccess: recordSpotifyAccessMock,
  }
})

vi.mock('@/lib/auth/spotify-kimlik', () => ({
  spotifyKimlikCakismasi: spotifyKimlikCakismasiMock,
}))

vi.mock('@/lib/platform-auth', () => ({
  getAppOrigin: () => 'http://127.0.0.1:3847',
  oauthCookieOptions: () => ({ httpOnly: true, path: '/' }),
}))

// BYOC (2026-09-23): route testi byoc.ts'in İÇİNİ değil route mantığını test
// eder — byoc.ts kendi testlerinde ayrı doğrulanır (lib/spotify/byoc.test.ts).
vi.mock('@/lib/spotify/byoc', () => ({
  resolveSpotifyClientCredentials: vi.fn(async () => ({
    clientId: 'test-client-id',
    clientSecret: 'test-client-secret',
    source: 'shared' as const,
  })),
}))

import { GET } from './route'
import { NextRequest } from 'next/server'
import { decrypt } from '@/lib/crypto/token-cipher'
import { resolveSpotifyClientCredentials } from '@/lib/spotify/byoc'

const originalFetch = global.fetch

function makeCallbackRequest(query = 'code=abc&state=xyz') {
  return new NextRequest(
    `http://127.0.0.1:3847/api/spotify/callback?${query}`,
    { headers: { cookie: 'spotify_oauth_state=xyz' } },
  )
}

function mockTokenAndIdentityFetch(options: {
  meStatus?: number
  meBody?: { id?: string; email?: string }
  tokenStatus?: number
  tokenBody?: unknown
} = {}) {
  const {
    meStatus = 200,
    meBody = { id: 'sp-user-1', email: 'arkadas@spotify.test' },
    tokenStatus = 200,
    tokenBody = {
      access_token: 'raw-access-token',
      refresh_token: 'raw-refresh-token',
      expires_in: 3600,
    },
  } = options

  global.fetch = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url.includes('accounts.spotify.com/api/token')) {
      return new Response(
        typeof tokenBody === 'string' ? tokenBody : JSON.stringify(tokenBody),
        { status: tokenStatus, headers: { 'Content-Type': 'application/json' } },
      )
    }
    if (url.includes('api.spotify.com/v1/me')) {
      return new Response(JSON.stringify(meBody), {
        status: meStatus,
        headers: { 'Content-Type': 'application/json' },
      })
    }
    throw new Error(`Unexpected fetch URL: ${url}`)
  }) as unknown as typeof fetch
}

describe('GET /api/spotify/callback', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    afterCallbacks.length = 0
    serviceUpsertMock.mockResolvedValue({ error: null })
    userUpsertMock.mockResolvedValue({ error: null })
    triggerSmartSyncIfNeededMock.mockResolvedValue(null)
    vi.mocked(resolveSpotifyClientCredentials).mockResolvedValue({
      clientId: 'test-client-id',
      clientSecret: 'test-client-secret',
      source: 'shared',
    })
    process.env.SPOTIFY_CLIENT_ID = 'test-client-id'
    process.env.SPOTIFY_CLIENT_SECRET = 'test-client-secret'
    process.env.TOKEN_ENCRYPTION_KEY = 'a'.repeat(32)
    mockTokenAndIdentityFetch()
  })

  afterEach(() => {
    global.fetch = originalFetch
  })

  it('service client ile yazar, user client çağırmaz, user_id oturumdan gelir ve tokenları şifreler', async () => {
    const res = await GET(makeCallbackRequest('code=abc&state=xyz&user_id=baska-user'))

    expect(resolveSpotifyClientCredentials).toHaveBeenCalledWith(AUTH_USER)
    expect(createServiceClientMock).toHaveBeenCalledTimes(1)
    expect(createClientMock).not.toHaveBeenCalled()
    expect(userUpsertMock).not.toHaveBeenCalled()
    expect(serviceUpsertMock).toHaveBeenCalledTimes(1)

    const savedRow = serviceUpsertMock.mock.calls[0]?.[0]
    if (!savedRow) throw new Error('upsert not called with a row')

    expect(savedRow.user_id).toBe(AUTH_USER.id)
    expect(savedRow.access_token).not.toBe('raw-access-token')
    expect(savedRow.refresh_token).not.toBe('raw-refresh-token')
    expect(decrypt(savedRow.access_token as string)).toBe('raw-access-token')
    expect(decrypt(savedRow.refresh_token as string)).toBe('raw-refresh-token')

    expect(res.headers.get('location')).toBe(
      'http://127.0.0.1:3847/settings/platforms?connected=spotify',
    )
  })

  it('dbError durumunda token sızdırmadan systemLog yazar ve spotify_db ile yönlendirir', async () => {
    serviceUpsertMock.mockResolvedValueOnce({
      error: {
        code: '42501',
        message: 'permission denied for table platform_connections',
      },
    })

    const res = await GET(makeCallbackRequest())

    expect(res.headers.get('location')).toBe(
      'http://127.0.0.1:3847/settings/platforms?error=spotify_db',
    )
    expect(systemLogMock).toHaveBeenCalledWith(
      expect.objectContaining({
        operation: 'spotify_callback_kaydet',
        userId: AUTH_USER.id,
        platform: 'spotify',
        severity: 'error',
        errorCode: '42501',
        errorMessage: 'permission denied for table platform_connections',
      }),
    )
    const serializedLog = JSON.stringify(systemLogMock.mock.calls)
    expect(serializedLog).not.toContain('raw-access-token')
    expect(serializedLog).not.toContain('raw-refresh-token')
    expect(recordSpotifyAccessMock).not.toHaveBeenCalled()
    expect(afterMock).not.toHaveBeenCalled()
  })

  it('/v1/me 403 dönerse bağlantıyı kaydeder, spotify_pending_access ile yönlendirir ve sync başlatmaz', async () => {
    mockTokenAndIdentityFetch({ meStatus: 403, meBody: {} })

    const res = await GET(makeCallbackRequest())

    expect(serviceUpsertMock).toHaveBeenCalledTimes(1)
    expect(recordSpotifyAccessMock).toHaveBeenCalledWith(
      AUTH_USER.id,
      { spotifyUserId: null, spotifyEmail: null, forbidden: true },
      'shared',
    )
    expect(afterMock).not.toHaveBeenCalled()
    expect(res.headers.get('location')).toBe(
      'http://127.0.0.1:3847/settings/platforms?error=spotify_pending_access',
    )
  })

  it('ilk senkronu Next after() içinde çalıştırır ve bitmesini gerçekten bekler', async () => {
    let resolveSync!: () => void
    let syncDone = false
    triggerSmartSyncIfNeededMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveSync = () => {
            syncDone = true
            resolve(null)
          }
        }),
    )

    await GET(makeCallbackRequest())

    expect(afterMock).toHaveBeenCalledTimes(1)
    expect(triggerSmartSyncIfNeededMock).not.toHaveBeenCalled()

    const scheduled = afterCallbacks[0]
    expect(scheduled).toBeTypeOf('function')

    let afterFinished = false
    const afterPromise = Promise.resolve(scheduled!()).then(() => {
      afterFinished = true
    })

    await Promise.resolve()
    await Promise.resolve()
    expect(triggerSmartSyncIfNeededMock).toHaveBeenCalledWith(AUTH_USER.id)
    expect(syncDone).toBe(false)
    expect(afterFinished).toBe(false)

    resolveSync()
    await afterPromise
    expect(afterFinished).toBe(true)
  })

  it('token değişimi başarısızsa yalnızca HTTP durumunu loglar (gövdeyi değil) ve yönlendirir', async () => {
    mockTokenAndIdentityFetch({
      tokenStatus: 400,
      tokenBody: { error: 'invalid_grant', error_description: 'secret-body-detail' },
    })

    const res = await GET(makeCallbackRequest())

    expect(res.headers.get('location')).toBe(
      'http://127.0.0.1:3847/settings/platforms?error=spotify_token_failed',
    )
    expect(systemLogMock).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: AUTH_USER.id,
        platform: 'spotify',
        severity: 'error',
      }),
    )
    const serializedLog = JSON.stringify(systemLogMock.mock.calls)
    expect(serializedLog).toContain('400')
    expect(serializedLog).not.toContain('secret-body-detail')
    expect(serializedLog).not.toContain('invalid_grant')
  })

  it('eksik Spotify kimlik bilgilerini loglar ve spotify_config ile yönlendirir', async () => {
    vi.mocked(resolveSpotifyClientCredentials).mockResolvedValueOnce(null)

    const res = await GET(makeCallbackRequest())

    expect(res.headers.get('location')).toBe(
      'http://127.0.0.1:3847/settings/platforms?error=spotify_config',
    )
    expect(systemLogMock).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: AUTH_USER.id,
        platform: 'spotify',
        severity: 'error',
      }),
    )
  })
})
