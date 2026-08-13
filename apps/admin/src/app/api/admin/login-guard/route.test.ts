import { describe, it, expect, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import { POST } from './route'
import { clearAttempts } from '@rosso/shared-admin-auth'

/**
 * Admin login brute-force koruması testleri (2026-08-13, FAZ GÜVENLİK).
 *
 * Korunan boşluk: admin `/login` parola denemeleri hiçbir sınırdan
 * geçmiyordu; web'de iki katman varken en yetkili yüzey açıktaydı.
 */

const EMAIL = 'admin@example.test'

function req(body: unknown): NextRequest {
  return new NextRequest('http://admin.test/api/admin/login-guard', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

beforeEach(() => {
  // Sayaç modül seviyesinde — testler arası sızmasın.
  clearAttempts(`admin-login:${EMAIL}`)
})

describe('POST /api/admin/login-guard — gövde doğrulama', () => {
  it('e-posta yoksa 400 döner (sayacı kirletmez)', async () => {
    expect((await POST(req({ action: 'check' }))).status).toBe(400)
  })

  it('geçersiz e-posta biçimini reddeder', async () => {
    expect((await POST(req({ email: 'not-an-email' }))).status).toBe(400)
  })

  it('aşırı uzun e-postayı reddeder', async () => {
    const long = `${'a'.repeat(330)}@x.test`
    expect((await POST(req({ email: long }))).status).toBe(400)
  })

  it('bozuk JSON gövdesinde çökmez', async () => {
    const bad = new NextRequest('http://admin.test/api/admin/login-guard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{{{',
    })
    expect((await POST(bad)).status).toBe(400)
  })
})

describe('POST /api/admin/login-guard — sayaç davranışı', () => {
  it('ilk denemelere izin verir', async () => {
    for (let i = 0; i < 4; i++) {
      const res = await POST(req({ email: EMAIL, action: 'check' }))
      expect(res.status).toBe(200)
    }
  })

  it('5 başarısız denemeden sonra 429 + Retry-After döner', async () => {
    /*
     * `MAX_ATTEMPTS = 5` (shared-admin-auth/pin.ts). Beşinci denemeden
     * sonra kilit devreye girer; altıncı istek Supabase'e HİÇ ulaşmaz.
     */
    for (let i = 0; i < 5; i++) {
      await POST(req({ email: EMAIL, action: 'check' }))
    }
    const blocked = await POST(req({ email: EMAIL, action: 'check' }))

    expect(blocked.status).toBe(429)
    expect(Number(blocked.headers.get('Retry-After'))).toBeGreaterThan(0)
    await expect(blocked.json()).resolves.toMatchObject({ blocked: true })
  })

  it("başarılı giriş ('success') sayacı sıfırlar", async () => {
    // Gerçek kullanıcı doğru şifreyi girince kilitli kalmamalı.
    for (let i = 0; i < 5; i++) {
      await POST(req({ email: EMAIL, action: 'check' }))
    }
    expect((await POST(req({ email: EMAIL, action: 'check' }))).status).toBe(429)

    await POST(req({ email: EMAIL, action: 'success' }))
    expect((await POST(req({ email: EMAIL, action: 'check' }))).status).toBe(200)
  })

  it('sayaç e-posta bazlı — farklı hesap etkilenmez', async () => {
    for (let i = 0; i < 6; i++) {
      await POST(req({ email: EMAIL, action: 'check' }))
    }
    const other = await POST(req({ email: 'baska@example.test', action: 'check' }))
    expect(other.status).toBe(200)
    clearAttempts('admin-login:baska@example.test')
  })

  it('e-posta büyük/küçük harf farkıyla sayacı atlatamaz', async () => {
    // 'Admin@X' ile 'admin@x' aynı hesap — normalize edilmezse
    // saldırgan harf değiştirerek limiti sonsuz kez sıfırlardı.
    for (let i = 0; i < 5; i++) {
      await POST(req({ email: EMAIL, action: 'check' }))
    }
    const upper = await POST(req({ email: EMAIL.toUpperCase(), action: 'check' }))
    expect(upper.status).toBe(429)
  })

  it('baştaki/sondaki boşlukla da atlatılamaz', async () => {
    for (let i = 0; i < 5; i++) {
      await POST(req({ email: EMAIL, action: 'check' }))
    }
    const padded = await POST(req({ email: `  ${EMAIL}  `, action: 'check' }))
    expect(padded.status).toBe(429)
  })
})
