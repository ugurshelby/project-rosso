import { afterEach, describe, it, expect, vi } from 'vitest'
import { SITE_IDENTITY, kimlikMailto, telifSatiri } from './site-identity'

/**
 * Kimlik sabitleri doğrulama sürecinde (program başvurusu) incelenir:
 * burada bozulan bir değer sitenin her yerinde bozulur. Test, yanlış
 * yazımın ve yasak alan adının (rosso.app başkasına ait) geri dönmesini önler.
 */
describe('SITE_IDENTITY', () => {
  it('kurucu ve ürün adı beklenen değerlerdir', () => {
    expect(SITE_IDENTITY.productName).toBe('Rosso')
    expect(SITE_IDENTITY.projectName).toBe('Project Rosso')
    expect(SITE_IDENTITY.founder).toBe('Muhammed Uğur Acıelma')
  })

  it('site adresi https ve sonunda eğik çizgi yok', () => {
    expect(SITE_IDENTITY.url).toBe('https://www.project-rosso.site')
    expect(SITE_IDENTITY.url.endsWith('/')).toBe(false)
  })

  it('iletişim e-postası site alan adındadır (başka alan adına kaçmaz)', () => {
    const alanAdi = new URL(SITE_IDENTITY.url).hostname.replace(/^www\./, '')
    expect(SITE_IDENTITY.email).toBe('iletisim@project-rosso.site')
    expect(SITE_IDENTITY.email.endsWith(`@${alanAdi}`)).toBe(true)
  })

  it('🔴 rosso.app bize ait değil — hiçbir kimlik alanında geçmez', () => {
    const tumu = JSON.stringify(SITE_IDENTITY).toLowerCase()
    expect(tumu).not.toContain('rosso.app')
  })

  it('profil bağlantıları beklenen adreslerdir', () => {
    expect(SITE_IDENTITY.linkedin).toBe(
      'https://www.linkedin.com/in/u%C4%9Fur-ac%C4%B1elma-06182b378/',
    )
    expect(SITE_IDENTITY.github).toBe('https://github.com/ugurshelby')
  })
})

describe('kimlik yardımcıları', () => {
  afterEach(() => vi.unstubAllEnvs())
  it('mailto bağlantısı kimlik e-postasını taşır', () => {
    expect(kimlikMailto()).toBe('mailto:iletisim@project-rosso.site')
  })

  it('kişisel telif satırı kurucuyu gösterir', () => {
    vi.stubEnv('NEXT_PUBLIC_ROSSO_INSTANCE', 'personal')
    expect(telifSatiri()).toBe('© 2026 Project Rosso · Muhammed Uğur Acıelma')
  })
  it('bağımsız telif satırı yalnız ürünü gösterir', () => {
    vi.stubEnv('NEXT_PUBLIC_ROSSO_INSTANCE', '')
    expect(telifSatiri()).toBe('© 2026 Project Rosso')
  })
})
