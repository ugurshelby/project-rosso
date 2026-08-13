import { describe, it, expect } from 'vitest'
import { parseDeepLink, authCallbackUrl, APP_SCHEME } from './deep-link'

/**
 * Deep link süzgeci testleri — FAZ KİMLİK-V2 (2026-08-13).
 *
 * `mobil-design.md` §14'ün üç şartı burada sınanıyor:
 * ① şema/host beyaz listesi ② parametre tip/uzunluk ③ ham parametre
 * doğrudan kullanılmaz.
 *
 * ⚠ Tehdit modeli gerçek: Android'de `autoVerify: false` olduğu için
 * `rosso://` şemasını BAŞKA bir uygulama da kaydedebilir ve kullanıcıya
 * sahte bağlantı gönderebilir. Buraya gelen her URL güvenilmezdir.
 */

describe('parseDeepLink — geçerli akış', () => {
  it('doğru şema+host+code kabul edilir', () => {
    const r = parseDeepLink('rosso://auth-callback?code=abc123XYZ')
    expect(r).toEqual({ kind: 'auth-callback', code: 'abc123XYZ' })
  })

  it('sağlayıcı hatası ayrı bir tür olarak döner', () => {
    const r = parseDeepLink('rosso://auth-callback?error=access_denied')
    expect(r).toEqual({ kind: 'auth-error', code: 'access_denied' })
  })

  it('URL-güvenli özel karakterler kabul edilir', () => {
    const r = parseDeepLink('rosso://auth-callback?code=a-b_c.d~e')
    expect(r.kind).toBe('auth-callback')
  })
})

describe('parseDeepLink — ① şema/host beyaz listesi', () => {
  it('yabancı şemayı reddeder', () => {
    for (const evil of [
      'https://evil.test/auth-callback?code=x',
      'javascript:alert(1)',
      'rossox://auth-callback?code=x',
      'file:///etc/passwd',
    ]) {
      expect(parseDeepLink(evil).kind).toBe('ignored')
    }
  })

  it('beyaz listede olmayan host\'u reddeder', () => {
    // Bilinmeyen host = güvenli tarafa düş.
    for (const host of ['admin', 'settings', 'evil', 'auth-callback-fake']) {
      expect(parseDeepLink(`rosso://${host}?code=x`).kind).toBe('ignored')
    }
  })

  it('reddetme sebebini SÖYLER (sessiz boşluk yok)', () => {
    const r = parseDeepLink('https://evil.test?code=x')
    expect(r.kind).toBe('ignored')
    if (r.kind === 'ignored') expect(r.reason.length).toBeGreaterThan(0)
  })
})

describe('parseDeepLink — ② parametre tip/uzunluk', () => {
  it('aşırı uzun code reddedilir', () => {
    const long = 'a'.repeat(600)
    expect(parseDeepLink(`rosso://auth-callback?code=${long}`).kind).toBe('ignored')
  })

  it('aşırı uzun URL reddedilir', () => {
    const huge = `rosso://auth-callback?code=${'a'.repeat(3000)}`
    expect(parseDeepLink(huge).kind).toBe('ignored')
  })

  it('code beklenmeyen karakter içeriyorsa reddedilir', () => {
    /*
     * Enjeksiyon denemeleri daha ilk kapıda elenmeli — kod aşağıdaki
     * katmanlara ham hâlde inmemeli.
     */
    for (const bad of [
      'rosso://auth-callback?code=<script>',
      "rosso://auth-callback?code=a'or'1",
      'rosso://auth-callback?code=a b',
      'rosso://auth-callback?code=%00',
    ]) {
      expect(parseDeepLink(bad).kind).toBe('ignored')
    }
  })

  it('hata kodu beklenmeyen karakter içeriyorsa reddedilir', () => {
    expect(parseDeepLink('rosso://auth-callback?error=<b>x</b>').kind).toBe('ignored')
  })

  it('code yoksa akış başlamaz', () => {
    expect(parseDeepLink('rosso://auth-callback').kind).toBe('ignored')
    expect(parseDeepLink('rosso://auth-callback?other=1').kind).toBe('ignored')
  })
})

describe('parseDeepLink — bozuk girdi', () => {
  it('boş/geçersiz değerlerde çökmez', () => {
    for (const bad of [null, undefined, '', 'not a url', '://', '{}']) {
      expect(parseDeepLink(bad as string).kind).toBe('ignored')
    }
  })
})

describe('authCallbackUrl', () => {
  it('app.json şemasıyla tutarlı', () => {
    // `app.json` → expo.scheme = 'rosso'. Sapma olursa OAuth dönüşü
    // uygulamaya HİÇ ulaşmaz (sessiz kırık).
    expect(APP_SCHEME).toBe('rosso')
    expect(authCallbackUrl()).toBe('rosso://auth-callback')
  })

  it('ürettiği adres kendi süzgecinden geçer', () => {
    // Kendi ürettiğimiz adres beyaz listeyi geçmiyorsa akış kurulamaz.
    const r = parseDeepLink(`${authCallbackUrl()}?code=test123`)
    expect(r.kind).toBe('auth-callback')
  })
})
