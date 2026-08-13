import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { NextRequest } from 'next/server'

/**
 * OAuth başlatma ucu testleri — FAZ KİMLİK-V2 (2026-08-13).
 *
 * Odak: **güvenlik davranışları**. Bu uç kullanıcıyı dış bir siteye
 * yönlendiriyor; doğrulanmayan her girdi bir açık yüzeyi.
 */

const signInWithOAuth = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ auth: { signInWithOAuth } }),
}))

vi.mock('@/lib/platform-auth', () => ({
  getAppOrigin: () => 'https://rosso.test',
}))

const ORIGINAL_FLAG = process.env.NEXT_PUBLIC_AUTH_PROVIDERS_ENABLED

beforeEach(() => {
  signInWithOAuth.mockReset()
  signInWithOAuth.mockResolvedValue({
    data: { url: 'https://accounts.google.com/o/oauth2/auth?x=1' },
    error: null,
  })
  process.env.NEXT_PUBLIC_AUTH_PROVIDERS_ENABLED = 'true'
})

afterEach(() => {
  if (ORIGINAL_FLAG === undefined) delete process.env.NEXT_PUBLIC_AUTH_PROVIDERS_ENABLED
  else process.env.NEXT_PUBLIC_AUTH_PROVIDERS_ENABLED = ORIGINAL_FLAG
})

async function call(provider: string, search = '') {
  const { GET } = await import('./route')
  const req = new NextRequest(`https://rosso.test/api/auth/oauth/${provider}${search}`)
  return GET(req, { params: Promise.resolve({ provider }) })
}

describe('OAuth başlatma — sağlayıcı doğrulama', () => {
  it('geçerli sağlayıcıda Supabase URL\'ine yönlendirir', async () => {
    const res = await call('google')
    expect(res.status).toBe(302)
    expect(res.headers.get('location')).toBe(
      'https://accounts.google.com/o/oauth2/auth?x=1'
    )
  })

  it('bilinmeyen sağlayıcıyı reddeder — Supabase\'e HİÇ gitmez', async () => {
    const res = await call('facebook')
    expect(res.headers.get('location')).toContain('/login?error=unknown_provider')
    expect(signInWithOAuth).not.toHaveBeenCalled()
  })

  it('sağlayıcı adını hata mesajına YANSITMAZ', async () => {
    // Yansıtılan girdi küçük de olsa bir yüzeydir.
    const res = await call('<script>alert(1)</script>')
    const loc = res.headers.get('location') ?? ''
    expect(loc).toContain('unknown_provider')
    expect(loc).not.toContain('script')
  })
})

describe('OAuth başlatma — açık yönlendirme koruması', () => {
  it('dış siteye giden `next` değerini reddeder', async () => {
    /*
     * ⚠ Bu testin konusu klasik bir open-redirect: saldırgan
     * `?next=https://evil.test` ile hazırladığı bağlantıyı paylaşır;
     * kullanıcı Rosso'da giriş yapar ve kendini saldırganın sitesinde
     * bulur. `safeNextPath` yalnız aynı-origin göreli yola izin verir.
     */
    for (const evil of [
      '?next=https://evil.test',
      '?next=//evil.test',
      '?next=/\\evil.test',
    ]) {
      signInWithOAuth.mockClear()
      await call('google', evil)
      const opts = signInWithOAuth.mock.calls[0][0]
      expect(opts.options.redirectTo).toContain('next=%2Fdashboard')
      expect(opts.options.redirectTo).not.toContain('evil.test')
    }
  })

  it('güvenli göreli yolu korur', async () => {
    await call('google', '?next=/playlists')
    const opts = signInWithOAuth.mock.calls[0][0]
    expect(opts.options.redirectTo).toContain('next=%2Fplaylists')
  })

  it('redirectTo daima kendi origin\'imize döner', async () => {
    await call('apple')
    const opts = signInWithOAuth.mock.calls[0][0]
    expect(opts.options.redirectTo.startsWith('https://rosso.test/api/auth/callback')).toBe(
      true
    )
  })
})

describe('OAuth başlatma — bayrak ve hata yolları', () => {
  it('bayrak kapalıyken akış hiç başlamaz', async () => {
    process.env.NEXT_PUBLIC_AUTH_PROVIDERS_ENABLED = 'false'
    const res = await call('google')
    expect(res.headers.get('location')).toContain('error=provider_disabled')
    expect(signInWithOAuth).not.toHaveBeenCalled()
  })

  it('Supabase hata dönerse login\'e anlaşılır kodla döner', async () => {
    signInWithOAuth.mockResolvedValue({ data: null, error: { message: 'boom' } })
    const res = await call('google')
    expect(res.headers.get('location')).toContain('error=oauth_start_failed')
  })

  it('Supabase url vermezse sessizce başarılı SAYMAZ', async () => {
    // `{ data: { url: undefined }, error: null }` — sessiz başarısızlık.
    signInWithOAuth.mockResolvedValue({ data: { url: undefined }, error: null })
    const res = await call('google')
    expect(res.headers.get('location')).toContain('error=oauth_start_failed')
  })
})
