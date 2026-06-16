import { describe, expect, it } from 'vitest'
import { validateRegister, safeNextPath } from './validation'

describe('validateRegister', () => {
  it('geçerli girişi kabul eder', () => {
    const r = validateRegister({
      email: 'a@b.com',
      password: 'hunter22',
      displayName: 'Ada',
    })
    expect(r.ok).toBe(true)
  })

  it('kısa şifreyi reddeder', () => {
    const r = validateRegister({ email: 'a@b.com', password: 'short', displayName: 'Ada' })
    expect(r).toEqual({ ok: false, error: 'Şifre en az 8 karakter olmalı.' })
  })

  it('geçersiz e-postayı reddeder', () => {
    const r = validateRegister({ email: 'nope', password: 'hunter22', displayName: 'Ada' })
    expect(r.ok).toBe(false)
  })

  it('boş görünen adı reddeder', () => {
    const r = validateRegister({ email: 'a@b.com', password: 'hunter22', displayName: '  ' })
    expect(r.ok).toBe(false)
  })
})

describe('safeNextPath (open redirect koruması)', () => {
  it('aynı-origin göreli yolu geçirir', () => {
    expect(safeNextPath('/recap')).toBe('/recap')
    expect(safeNextPath('/settings/automations')).toBe('/settings/automations')
  })

  it('null/boş için varsayılana düşer', () => {
    expect(safeNextPath(null)).toBe('/dashboard')
    expect(safeNextPath('')).toBe('/dashboard')
  })

  it('protokol-bağıl ve dış hedefleri reddeder', () => {
    expect(safeNextPath('//evil.com')).toBe('/dashboard')
    expect(safeNextPath('/\\evil.com')).toBe('/dashboard')
    expect(safeNextPath('https://evil.com')).toBe('/dashboard')
    expect(safeNextPath('http://evil.com')).toBe('/dashboard')
    expect(safeNextPath('javascript:alert(1)')).toBe('/dashboard')
  })
})
