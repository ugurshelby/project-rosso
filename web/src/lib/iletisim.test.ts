import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { destekEpostasi, gizlilikEpostasi } from './iletisim'
import { SITE_IDENTITY } from './site-identity'

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_ROSSO_INSTANCE', 'personal')
  vi.stubEnv('NEXT_PUBLIC_SUPPORT_EMAIL', '')
  vi.stubEnv('NEXT_PUBLIC_PRIVACY_EMAIL', '')
})
afterEach(() => vi.unstubAllEnvs())

describe('destekEpostasi', () => {
  it('kimlik e-postasını döndürür', () => {
    expect(destekEpostasi()).toBe(SITE_IDENTITY.email)
  })

  it('🔴 env ile ezilemez — site tek adres gösterir', () => {
    process.env.NEXT_PUBLIC_SUPPORT_EMAIL = 'baska@ornek.com'
    expect(destekEpostasi()).toBe(SITE_IDENTITY.email)
  })

  it('🔴 rosso.app alan adında değildir — o alan bize ait değil', () => {
    expect(destekEpostasi()?.toLowerCase()).not.toContain('rosso.app')
  })
})

describe('gizlilikEpostasi', () => {
  it('destek ile aynı kanalı kullanır', () => {
    expect(gizlilikEpostasi()).toBe(destekEpostasi())
  })

  it('🔴 env ile ezilemez — KVKK başvurusu yabancı bir adrese gitmez', () => {
    process.env.NEXT_PUBLIC_PRIVACY_EMAIL = 'privacy@rosso.app'
    expect(gizlilikEpostasi()).toBe(SITE_IDENTITY.email)
  })
})

describe('bağımsız iletişim', () => {
  beforeEach(() => vi.stubEnv('NEXT_PUBLIC_ROSSO_INSTANCE', ''))

  it('adres tanımında kişisel adrese düşmez', () => {
    expect(destekEpostasi()).toBeNull()
    expect(gizlilikEpostasi()).toBeNull()
  })

  it('kurulumun destek ve gizlilik adreslerini kullanır', () => {
    vi.stubEnv('NEXT_PUBLIC_SUPPORT_EMAIL', 'support@example.org')
    expect(destekEpostasi()).toBe('support@example.org')
    expect(gizlilikEpostasi()).toBe('support@example.org')
    vi.stubEnv('NEXT_PUBLIC_PRIVACY_EMAIL', 'privacy@example.org')
    expect(gizlilikEpostasi()).toBe('privacy@example.org')
  })

  it('yabancı eskimiş alan adını ve alt alanlarını reddeder', () => {
    vi.stubEnv('NEXT_PUBLIC_SUPPORT_EMAIL', 'support@rosso.app')
    vi.stubEnv('NEXT_PUBLIC_PRIVACY_EMAIL', 'privacy@help.rosso.app')
    expect(destekEpostasi()).toBeNull()
    expect(gizlilikEpostasi()).toBeNull()
  })
})
