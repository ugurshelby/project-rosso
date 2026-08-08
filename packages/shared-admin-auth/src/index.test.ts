// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('server-only', () => ({}))

describe('verifyPin', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  it('doğru PIN kabul eder', async () => {
    vi.stubEnv('ADMIN_PIN', '123456')
    const { verifyPin } = await import('./index')
    expect(verifyPin('123456')).toBe(true)
  })

  it('yanlış PIN reddeder', async () => {
    vi.stubEnv('ADMIN_PIN', '123456')
    const { verifyPin } = await import('./index')
    expect(verifyPin('999999')).toBe(false)
  })

  it('ADMIN_PIN env yoksa her zaman false döner', async () => {
    vi.stubEnv('ADMIN_PIN', '')
    const { verifyPin } = await import('./index')
    expect(verifyPin('000000')).toBe(false)
  })
})

describe('admin session token', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.stubEnv('ADMIN_SESSION_SECRET', 'test-secret-32-bytes-long-padding!!')
  })

  it('imzalanan token doğrulama geçer', async () => {
    const { signAdminSession, verifyAdminSession } = await import('./index')
    const token = await signAdminSession()
    expect(await verifyAdminSession(token)).toBe(true)
  })

  it('kurcalanmış token reddedilir', async () => {
    const { signAdminSession, verifyAdminSession } = await import('./index')
    const token = await signAdminSession()
    const tampered = token.slice(0, -5) + 'XXXXX'
    expect(await verifyAdminSession(tampered)).toBe(false)
  })

  it('geçersiz/rastgele string reddedilir', async () => {
    const { verifyAdminSession } = await import('./index')
    expect(await verifyAdminSession('not.a.valid.token')).toBe(false)
  })
})

describe('rate limit', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  it('5 başarısız denemeden önce izin verir', async () => {
    const { checkRateLimit, recordFailedAttempt } = await import('./index')
    const ip = '10.0.0.1'
    for (let i = 0; i < 4; i++) recordFailedAttempt(ip)
    expect(checkRateLimit(ip).allowed).toBe(true)
  })

  it('5. denemeden sonra kilitler', async () => {
    const { checkRateLimit, recordFailedAttempt } = await import('./index')
    const ip = '10.0.0.2'
    for (let i = 0; i < 5; i++) recordFailedAttempt(ip)
    const result = checkRateLimit(ip)
    expect(result.allowed).toBe(false)
    expect(result.retryAfterMs).toBeGreaterThan(0)
  })

  it('kilit süresi dolunca tekrar izin verir', async () => {
    vi.useFakeTimers()
    try {
      const { checkRateLimit, recordFailedAttempt } = await import('./index')
      const ip = '10.0.0.3'
      for (let i = 0; i < 5; i++) recordFailedAttempt(ip)
      expect(checkRateLimit(ip).allowed).toBe(false)
      vi.advanceTimersByTime(15 * 60 * 1000 + 1000)
      expect(checkRateLimit(ip).allowed).toBe(true)
    } finally {
      vi.useRealTimers()
    }
  })
})
