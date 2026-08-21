import { describe, it, expect, vi, beforeEach } from 'vitest'

/**
 * `apiAuth` — API rotalarında oturum kapısı.
 *
 * Ölçülmüş kırık (2026-08-22): 16 API rotası `requireAuth()` kullanıyordu
 * ve o fonksiyon `redirect()` çağırıyor. Sonuç: oturumsuz `fetch()` isteği
 * **HTTP 307 + HTML login sayfası** alıyordu. İstemci `res.json()` deyince
 * ayrıştırma hatası veriyor, gerçek sebep ("oturum yok") kayboluyordu.
 *
 * Güvenlik açığı DEĞİLDİ — erişim engelleniyordu. Ama hata mesajı
 * okunamıyordu, yani kullanıcı anlamsız bir arıza görüyordu.
 */

const getCurrentUserMock = vi.fn()
vi.mock('@/lib/supabase/server', () => ({ createClient: vi.fn() }))
vi.mock('react', async () => {
  const gercek = await vi.importActual<typeof import('react')>('react')
  return { ...gercek, cache: (fn: unknown) => fn }
})

beforeEach(() => vi.resetModules())

async function apiAuthYukle(user: unknown) {
  vi.doMock('@/lib/supabase/server', () => ({
    createClient: async () => ({ auth: { getUser: async () => ({ data: { user } }) } }),
  }))
  const mod = await import('./index')
  return mod.apiAuth
}

describe('apiAuth', () => {
  it('🔴 oturum yoksa 401 döner — YÖNLENDİRMEZ', async () => {
    const apiAuth = await apiAuthYukle(null)
    const sonuc = await apiAuth()

    expect(sonuc.ok).toBe(false)
    if (sonuc.ok) return
    expect(sonuc.response.status, 'yönlendirme yapılıyor olabilir').toBe(401)
    expect(sonuc.response.headers.get('location'), '401 yanıtında location olmamalı').toBeNull()
  })

  it('401 gövdesi JSON ve okunabilir mesaj taşır', async () => {
    const apiAuth = await apiAuthYukle(null)
    const sonuc = await apiAuth()
    if (sonuc.ok) throw new Error('oturumsuzken ok:true dönmemeli')

    expect(sonuc.response.headers.get('content-type')).toContain('application/json')
    const govde = (await sonuc.response.json()) as { error?: string }
    expect(govde.error).toBeTruthy()
  })

  it('oturum varsa kullanıcıyı döner', async () => {
    const apiAuth = await apiAuthYukle({ id: 'kullanici-1' })
    const sonuc = await apiAuth()

    expect(sonuc.ok).toBe(true)
    if (!sonuc.ok) return
    expect(sonuc.user.id).toBe('kullanici-1')
  })
})
