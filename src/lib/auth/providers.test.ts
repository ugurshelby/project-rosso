import { describe, it, expect } from 'vitest'
import {
  AUTH_PROVIDERS,
  isAuthProvider,
  authProvidersEnabled,
} from './providers'

/**
 * Sağlayıcı envanteri testleri — FAZ KİMLİK-V2 (2026-08-13).
 */

describe('AUTH_PROVIDERS', () => {
  it('Google ve Apple içerir', () => {
    expect(AUTH_PROVIDERS.map((p) => p.id)).toEqual(['google', 'apple'])
  })

  it('Spotify GİRİŞ sağlayıcısı DEĞİLDİR', () => {
    /*
     * Bilinçli karar (gerekçe: providers.ts başlığı). Spotify 9 scope'lu
     * bir VERİ BAĞLANTISI olarak kalıyor; giriş sağlayıcısı yapmak
     * ① kayıt ekranında ağır izin istemek ② aynı hesabın token'ını iki
     * ayrı yerde (auth.identities + platform_connections) yönetmek
     * demekti.
     *
     * Bu test, ileride biri "planda Spotify de vardı" diye listeye
     * eklerse durup gerekçeyi okumasını sağlar.
     */
    expect(AUTH_PROVIDERS.map((p) => p.id)).not.toContain('spotify')
  })

  it('her sağlayıcı panel kurulumu gerektirdiğini belirtir', () => {
    // Kod hazır olsa da Supabase panelinde açılmadan çalışmaz —
    // Efendim'in manuel iş listesinin kaynağı bu bayrak.
    for (const p of AUTH_PROVIDERS) {
      expect(p.requiresDashboardSetup).toBe(true)
      expect(p.label.length).toBeGreaterThan(0)
    }
  })

  it('kimlikler benzersiz', () => {
    const ids = AUTH_PROVIDERS.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('isAuthProvider', () => {
  it('bilinen sağlayıcıları kabul eder', () => {
    expect(isAuthProvider('google')).toBe(true)
    expect(isAuthProvider('apple')).toBe(true)
  })

  it('bilinmeyen değerleri reddeder', () => {
    /*
     * Bu fonksiyon bir URL parçasını (`/api/auth/oauth/[provider]`)
     * doğruluyor. Süzgeçten geçmeyen bir değer doğrudan Supabase'e
     * iletilirse hata mesajı sızdırabilir.
     */
    for (const bad of [
      'spotify',
      'facebook',
      '',
      'GOOGLE',
      'google ',
      '../admin',
      null,
      undefined,
      123,
      {},
    ]) {
      expect(isAuthProvider(bad)).toBe(false)
    }
  })
})

describe('authProvidersEnabled', () => {
  it('varsayılan KAPALI — panel kurulumu yapılmadan düğme çıkmaz', () => {
    /*
     * ⚠ Güvenli varsayılan burada "kapalı": sağlayıcı Supabase'de
     * açılmadan düğme gösterilirse kullanıcı "Unsupported provider"
     * hata sayfasına düşer. Kod önce çıkar, sağlayıcı sonra açılır.
     */
    expect(authProvidersEnabled(undefined)).toBe(false)
    expect(authProvidersEnabled('')).toBe(false)
    expect(authProvidersEnabled('false')).toBe(false)
    expect(authProvidersEnabled('1')).toBe(false)
    expect(authProvidersEnabled('yes')).toBe(false)
  })

  it('yalnız açık "true" açar (harf/boşluk toleranslı)', () => {
    expect(authProvidersEnabled('true')).toBe(true)
    expect(authProvidersEnabled('TRUE')).toBe(true)
    expect(authProvidersEnabled('  True  ')).toBe(true)
  })
})
