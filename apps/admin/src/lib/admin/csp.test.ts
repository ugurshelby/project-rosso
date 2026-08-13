import { describe, it, expect } from 'vitest'
import {
  buildAdminCsp,
  generateAdminNonce,
  isAdminStaticPath,
  isAdminNonceEligible,
  resolveAdminCspMode,
  ADMIN_STATIC_PATHS,
  ADMIN_CSP_NONCE_HEADER,
} from './csp'

/**
 * Admin CSP nonce testleri (2026-08-13, FAZ GÜVENLİK).
 *
 * Admin'de nonce'un yanlış uygulanmasının bedeli web'den ağır:
 * `/login` ölürse **kimse panele giremez** — kilitli kapının anahtarı
 * içeride kalır.
 */

describe('generateAdminNonce', () => {
  it('her çağrıda farklı değer üretir', () => {
    const values = new Set(Array.from({ length: 200 }, () => generateAdminNonce()))
    expect(values.size).toBe(200)
  })

  it("Next.js'in nonce regex'ine uyar", () => {
    // next/dist/server/app-render/get-script-nonce-from-header.js
    const nextNonceRegex = /^'nonce-([A-Za-z0-9+/_-]+={0,2})'$/
    for (let i = 0; i < 100; i++) {
      expect(`'nonce-${generateAdminNonce()}'`).toMatch(nextNonceRegex)
    }
  })
})

describe('isAdminStaticPath', () => {
  it('build çıktısındaki statik rotaları tanır', () => {
    // `npm run build:admin` → `○ /login`, `○ /admin/verify`
    for (const p of ADMIN_STATIC_PATHS) {
      expect(isAdminStaticPath(p)).toBe(true)
    }
  })

  it('panel sayfaları dinamiktir (nonce alır)', () => {
    for (const p of ['/admin', '/admin/users', '/admin/system', '/admin/jobs']) {
      expect(isAdminStaticPath(p)).toBe(false)
    }
  })

  it('benzer adlı yolları yanlışlıkla statik saymaz', () => {
    expect(isAdminStaticPath('/loginx')).toBe(false)
    expect(isAdminStaticPath('/admin/verify-something')).toBe(false)
  })
})

describe('isAdminNonceEligible', () => {
  it('panel sayfaları nonce alır', () => {
    for (const p of ['/admin', '/admin/users', '/admin/system', '/admin/users/42']) {
      expect(isAdminNonceEligible(p)).toBe(true)
    }
  })

  it('statik sayfalar nonce ALMAZ (giriş yüzeyi ölmemeli)', () => {
    // `/login` veya `/admin/verify` ölürse panele hiç girilemez.
    expect(isAdminNonceEligible('/login')).toBe(false)
    expect(isAdminNonceEligible('/admin/verify')).toBe(false)
  })

  it('tanımsız yollar (404) nonce ALMAZ', () => {
    /*
     * ⚠ Web tarafında canlıda ölçülen kırığın admin karşılığı:
     * tanımsız yollar statik `/_not-found`'a düşer, pathname hiçbir
     * statik yolla eşleşmez, nonce'lu politika alıp script'lerini
     * kaybederdi. Beyaz liste bu sınıfı kapatıyor.
     */
    for (const p of ['/xyz-yok', '/rastgele/derin', '/adminX']) {
      expect(isAdminNonceEligible(p)).toBe(false)
    }
  })
})

describe('buildAdminCsp', () => {
  const nonce = 'AdminTESTnonce12345678=='

  it('nonce modunda script-src\'te unsafe-inline BIRAKMAZ', () => {
    const scriptSrc = buildAdminCsp(nonce, true)
      .split('; ')
      .find((d) => d.startsWith('script-src'))
    expect(scriptSrc).toContain(`'nonce-${nonce}'`)
    expect(scriptSrc).toContain("'strict-dynamic'")
    expect(scriptSrc).not.toContain('unsafe-inline')
  })

  it('nonce yoksa çalışan (unsafe-inline) politikaya döner', () => {
    /*
     * `/login` bu dalı kullanır. Burası bozulursa giriş sayfası ölür ve
     * panele erişim tamamen kapanır — testin varlık sebebi bu.
     */
    const csp = buildAdminCsp(null, true)
    expect(csp).toContain("script-src 'self' 'unsafe-inline'")
    expect(csp).not.toContain('nonce-')
    expect(csp).not.toContain('strict-dynamic')
  })

  it("production'da 'unsafe-eval' yok", () => {
    expect(buildAdminCsp(nonce, true)).not.toContain("'unsafe-eval'")
    expect(buildAdminCsp(null, true)).not.toContain("'unsafe-eval'")
  })

  it('temel kısıtlamalar her iki modda korunur', () => {
    for (const n of [nonce, null]) {
      const csp = buildAdminCsp(n, true)
      expect(csp).toContain("default-src 'self'")
      expect(csp).toContain("frame-ancestors 'none'")
      expect(csp).toContain("object-src 'none'")
      expect(csp).toContain("base-uri 'self'")
      expect(csp).toContain("form-action 'self'")
      // Supabase kesilirse panel tüm veriyi kaybeder.
      expect(csp).toContain('https://*.supabase.co')
    }
  })
})

describe('resolveAdminCspMode', () => {
  it('varsayılan açık, yalnız "off" kapatır', () => {
    expect(resolveAdminCspMode(undefined)).toBe('on')
    expect(resolveAdminCspMode('anything')).toBe('on')
    expect(resolveAdminCspMode('off')).toBe('off')
    expect(resolveAdminCspMode('  OFF ')).toBe('off')
  })
})

describe('ADMIN_CSP_NONCE_HEADER', () => {
  it("web'in başlığından FARKLI bir ad kullanır", () => {
    // İki uygulama aynı tarayıcıda açıkken başlıklar karışmasın.
    expect(ADMIN_CSP_NONCE_HEADER).toBe('x-rosso-admin-csp-nonce')
    expect(ADMIN_CSP_NONCE_HEADER).not.toBe('x-rosso-csp-nonce')
  })
})
