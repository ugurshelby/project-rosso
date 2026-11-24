import { describe, it, expect, afterEach } from 'vitest'
import { destekEpostasi, gizlilikEpostasi } from './iletisim'
import { SITE_IDENTITY } from './site-identity'

/**
 * Bu testlerin varlık sebebi ölçülmüş bir kırıktır (2026-08-19):
 * `/help` ve `/privacy` sayfaları `destek@rosso.app` / `privacy@rosso.app`
 * gösteriyordu, ama **`rosso.app` bize ait değil** — başka bir şirketin
 * alan adı. Kullanıcı KVKK başvurusunu yabancı bir tarafa yazıyordu.
 *
 * 2026-10-12: adresler artık `site-identity.ts`ten gelir; eski env'ler
 * (NEXT_PUBLIC_SUPPORT_EMAIL / NEXT_PUBLIC_PRIVACY_EMAIL) okunmaz.
 */

const YEDEK = {
  destek: process.env.NEXT_PUBLIC_SUPPORT_EMAIL,
  gizlilik: process.env.NEXT_PUBLIC_PRIVACY_EMAIL,
}

afterEach(() => {
  if (YEDEK.destek === undefined) delete process.env.NEXT_PUBLIC_SUPPORT_EMAIL
  else process.env.NEXT_PUBLIC_SUPPORT_EMAIL = YEDEK.destek
  if (YEDEK.gizlilik === undefined) delete process.env.NEXT_PUBLIC_PRIVACY_EMAIL
  else process.env.NEXT_PUBLIC_PRIVACY_EMAIL = YEDEK.gizlilik
})

describe('destekEpostasi', () => {
  it('kimlik e-postasını döndürür', () => {
    expect(destekEpostasi()).toBe(SITE_IDENTITY.email)
  })

  it('🔴 env ile ezilemez — site tek adres gösterir', () => {
    process.env.NEXT_PUBLIC_SUPPORT_EMAIL = 'baska@ornek.com'
    expect(destekEpostasi()).toBe(SITE_IDENTITY.email)
  })

  it('🔴 rosso.app alan adında değildir — o alan bize ait değil', () => {
    expect(destekEpostasi().toLowerCase()).not.toContain('rosso.app')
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
