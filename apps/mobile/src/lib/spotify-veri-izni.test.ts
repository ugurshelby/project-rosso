import { describe, it, expect } from 'vitest'
import { spotifyVeriIzniGerekliMi } from './spotify-veri-izni'

/**
 * Spotify ile girip veri bağlamayan kullanıcıya özel çağrı — web ↔ mobil
 * parite sözleşmesi (2026-08-26, refine turu).
 *
 * Web'in `dashboard-alerts.test.ts`teki eşdeğer testiyle aynı senaryoları
 * kapsar; mobil tarafın kendi veri kaynağı (client-side `identities`)
 * kullanılıyor ama nihai karar aynı olmalı.
 */

function kimlik(provider: string) {
  return [{ provider }] as unknown as Parameters<typeof spotifyVeriIzniGerekliMi>[0]
}

describe('spotifyVeriIzniGerekliMi', () => {
  it('Spotify ile girip veri bağlamayan kullanıcıda true', () => {
    expect(spotifyVeriIzniGerekliMi(kimlik('spotify'), false, false)).toBe(true)
  })

  it('Spotify ile girip veri de bağlayan kullanıcıda false', () => {
    expect(spotifyVeriIzniGerekliMi(kimlik('spotify'), true, false)).toBe(false)
  })

  it('e-posta ile giren (Spotify girişi olmayan) kullanıcıya çıkmaz', () => {
    // Genel bağlantı akışı ayrı bir yerde ele alınır — bu bayrak yalnız
    // "Spotify'la GİRDİ ama veri yok" durumuna özel.
    expect(spotifyVeriIzniGerekliMi(kimlik('email'), false, false)).toBe(false)
  })

  it('identities tanımsızsa (henüz yüklenmedi) false — erken banner yok', () => {
    expect(spotifyVeriIzniGerekliMi(undefined, false, false)).toBe(false)
  })

  it('🔴 platformlar YÜKLENİRKEN true dönmez — yanlış pozitif riski', () => {
    /*
     * `platforms.data` henüz gelmediyse `connected` varsayılan olarak
     * `false` okunur. Bu ANI banner göstermeye çevirirsek, kısa bir an
     * için gerçekten bağlı olan kullanıcıya bile "bağlamadın" der —
     * sayfa açılışında göz kırpması (flash of wrong state).
     */
    expect(spotifyVeriIzniGerekliMi(kimlik('spotify'), false, true)).toBe(false)
  })

  it('birden çok identity içinde Spotify varsa yakalar', () => {
    const cok = [{ provider: 'email' }, { provider: 'spotify' }] as unknown as Parameters<
      typeof spotifyVeriIzniGerekliMi
    >[0]
    expect(spotifyVeriIzniGerekliMi(cok, false, false)).toBe(true)
  })
})
