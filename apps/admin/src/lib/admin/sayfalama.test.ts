import { describe, it, expect } from 'vitest'
import { sayfaPenceresi, aramaTerimi, kullaniciEslesiyorMu } from './sayfalama'

/**
 * Sayfalama/arama testleri — FAZ ADMIN-V2 (2026-08-13).
 *
 * Odak: **sınır koşulları**. Sayfalamada hatalar hep uçlarda çıkar
 * (boş liste, aralık dışı sayfa, tam bölünen sayfa sayısı) ve panelde
 * boş bir ekran olarak görünür — "veri yok" sanılır.
 */

describe('sayfaPenceresi — normal akış', () => {
  it('ilk sayfa doğru dilim verir', () => {
    const w = sayfaPenceresi('1', 120, 50)
    expect(w).toEqual({ page: 1, totalPages: 3, from: 0, to: 50 })
  })

  it('orta sayfa doğru dilim verir', () => {
    const w = sayfaPenceresi('2', 120, 50)
    expect(w).toEqual({ page: 2, totalPages: 3, from: 50, to: 100 })
  })

  it('son sayfa eksik dilimde de doğru', () => {
    // 120 kayıt / 50 → son sayfada 20 kayıt var; `to` taşsa da slice güvenli.
    const w = sayfaPenceresi('3', 120, 50)
    expect(w.from).toBe(100)
    expect(w.totalPages).toBe(3)
  })

  it('tam bölünen sayıda fazladan boş sayfa üretmez', () => {
    // 100/50 = 2 sayfa olmalı, 3 değil.
    expect(sayfaPenceresi('1', 100, 50).totalPages).toBe(2)
  })
})

describe('sayfaPenceresi — sınır koşulları', () => {
  it('aralık dışı sayfa SON sayfaya sabitlenir (boş ekran yok)', () => {
    /*
     * `?page=999` ya da kayıt silindikten sonra eski bir bağlantı.
     * Boş liste göstermek "veri yok" gibi okunur — yanıltıcı.
     */
    const w = sayfaPenceresi('999', 120, 50)
    expect(w.page).toBe(3)
    expect(w.from).toBe(100)
  })

  it('0, negatif ve bozuk değerler 1. sayfaya düşer', () => {
    for (const bad of ['0', '-5', 'abc', '', undefined, 'NaN', '1e999']) {
      expect(sayfaPenceresi(bad, 120, 50).page).toBeGreaterThanOrEqual(1)
    }
  })

  it('boş listede bile 1 sayfa vardır', () => {
    // totalPages = 0 olsaydı "1 / 0" gibi anlamsız bir gösterim çıkardı.
    const w = sayfaPenceresi('1', 0, 50)
    expect(w).toEqual({ page: 1, totalPages: 1, from: 0, to: 50 })
  })

  it('tek kayıtta tek sayfa', () => {
    expect(sayfaPenceresi('1', 1, 50).totalPages).toBe(1)
  })
})

describe('aramaTerimi', () => {
  it('kırpar ve küçültür', () => {
    expect(aramaTerimi('  AhMeT@Test.COM ')).toBe('ahmet@test.com')
  })

  it('boş/eksik değerde boş dize döner', () => {
    expect(aramaTerimi(undefined)).toBe('')
    expect(aramaTerimi('   ')).toBe('')
  })

  it('aşırı uzun terimi sınırlar', () => {
    // Sınırsız terim hem sorguyu kirletir hem başlık düzenini bozar.
    expect(aramaTerimi('a'.repeat(500)).length).toBe(120)
  })
})

describe('kullaniciEslesiyorMu', () => {
  const user = { email: 'Ahmet@Test.com', id: 'abc-123-def' }

  it('boş terim HERKESİ eşleştirir (arama yok demektir)', () => {
    // ⚠ "sonuç yok" ile "arama yapılmadı" karıştırılmamalı.
    expect(kullaniciEslesiyorMu(user, '')).toBe(true)
  })

  it('e-postada kısmi eşleşme bulur (harf duyarsız)', () => {
    expect(kullaniciEslesiyorMu(user, 'ahmet')).toBe(true)
    expect(kullaniciEslesiyorMu(user, 'test.com')).toBe(true)
  })

  it('kullanıcı ID ile eşleşir', () => {
    expect(kullaniciEslesiyorMu(user, 'abc-123')).toBe(true)
  })

  it('eşleşmeyeni reddeder', () => {
    expect(kullaniciEslesiyorMu(user, 'mehmet')).toBe(false)
  })

  it('e-postası olmayan kullanıcıda çökmez', () => {
    // OAuth kullanıcılarında e-posta gelmeyebilir (KİMLİK-V2 kenar durumu).
    expect(kullaniciEslesiyorMu({ email: null, id: 'xyz' }, 'xyz')).toBe(true)
    expect(kullaniciEslesiyorMu({ email: null, id: 'xyz' }, 'abc')).toBe(false)
  })
})
