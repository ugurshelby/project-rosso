import { describe, it, expect, vi } from 'vitest'

// `vertex-core` ağ/Supabase çeker; bu dosyada test edilen `validateAiSelection`
// saf bir fonksiyon, o yüzden çekirdek modül tamamen mock'lanıyor.
vi.mock('./vertex-core', () => ({
  AI_MODELS: { curation: 'gemini-2.5-flash', catalogEnrichment: 'gemini-2.5-flash' },
  callVertexJson: vi.fn(async () => null),
  aiKullanilabilir: vi.fn(() => false),
  vertexKimlikSecenekleri: vi.fn(() => null),
}))

import { indekslerdenIdlere, validateAiSelection, type AiCandidateTrack } from './gemini-client'

// ---------------------------------------------------------------------------
// validateAiSelection — AI ile kullanıcı arasındaki BİRİNCİ bariyer.
//
// Buradaki her kural bir GÜVENLİK kuralıdır, stil değil:
//  • Kullanıcının çıkardığı şarkı geri gelemez (Efendim'in hard rule'u).
//  • AI havuzda olmayan bir id uydurursa listeye giremez.
//  • Liste hedeften az kalırsa deterministik olarak tamamlanır (§4).
//
// İkinci bariyer SQL'de (`save_mood_pkg_payload`, migration 0312) — ikisi
// BİRBİRİNDEN BAĞIMSIZ olmalı; bu testler TS tarafının kendi başına doğru
// olduğunu garanti eder.
// ---------------------------------------------------------------------------

function aday(id: string): AiCandidateTrack {
  return { id, t: `title-${id}`, a: `artist-${id}`, pc: 1 }
}

const HAVUZ = ['a', 'b', 'c', 'd', 'e'].map(aday)

describe('validateAiSelection', () => {
  it('AI’ın uydurduğu (havuzda olmayan) id’leri eler', () => {
    const sonuc = validateAiSelection(['a', 'HAYALET', 'b'], HAVUZ, [], 5)
    expect(sonuc).not.toContain('HAYALET')
    expect(sonuc.slice(0, 2)).toEqual(['a', 'b'])
  })

  it('kullanıcının çıkardığı şarkıyı ASLA geri getirmez (hard rule)', () => {
    // AI açıkça 'c'yi seçse bile gizlenmişse geçemez.
    const sonuc = validateAiSelection(['a', 'c', 'b'], HAVUZ, ['c'], 5)
    expect(sonuc).not.toContain('c')
  })

  it('gizlenmiş şarkı deterministik TAMAMLAMA sırasında da geri gelmez', () => {
    // En kritik senaryo: AI hiçbir şey seçmese ve liste havuzdan doldurulsa
    // bile gizli şarkı sızmamalı.
    const sonuc = validateAiSelection([], HAVUZ, ['b', 'd'], 5)
    expect(sonuc).not.toContain('b')
    expect(sonuc).not.toContain('d')
    expect(sonuc).toEqual(['a', 'c', 'e'])
  })

  it('tekrar eden id’leri tekler', () => {
    const sonuc = validateAiSelection(['a', 'a', 'a', 'b'], HAVUZ, [], 5)
    expect(sonuc.filter((x) => x === 'a')).toHaveLength(1)
  })

  it('eksik kalan kontenjanı havuzun SKOR sırasından tamamlar', () => {
    // AI yalnız 'e' döndü; kalan 4 slot havuz sırasıyla dolmalı.
    const sonuc = validateAiSelection(['e'], HAVUZ, [], 5)
    expect(sonuc[0]).toBe('e')
    expect(sonuc).toHaveLength(5)
    expect([...sonuc].sort()).toEqual(['a', 'b', 'c', 'd', 'e'])
  })

  it('limiti asla aşmaz', () => {
    const sonuc = validateAiSelection(['a', 'b', 'c', 'd', 'e'], HAVUZ, [], 3)
    expect(sonuc).toHaveLength(3)
  })

  it('AI’ın sırasını korur (kürasyon kararı tamamlamadan önce gelir)', () => {
    const sonuc = validateAiSelection(['d', 'b'], HAVUZ, [], 4)
    expect(sonuc.slice(0, 2)).toEqual(['d', 'b'])
  })

  it('havuz boşsa boş döner, uydurmaz', () => {
    expect(validateAiSelection(['a', 'b'], [], [], 5)).toEqual([])
  })

  it('tüm havuz gizlenmişse boş döner (çağıran SQL fallback’ine düşer)', () => {
    const sonuc = validateAiSelection(['a', 'b'], HAVUZ, ['a', 'b', 'c', 'd', 'e'], 5)
    expect(sonuc).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// indekslerdenIdlere — `mood-v2-indeks`'ten beri model uuid değil sıra numarası
// döndürüyor ve uuid eşlemesi BİZDE yapılıyor. Bu fonksiyon, modelin
// çıktısının listelere dokunmadan önce geçtiği İLK kapı; `validateAiSelection`
// ikinci, SQL (`save_mood_pkg_payload`) üçüncü.
// ---------------------------------------------------------------------------

describe('indekslerdenIdlere', () => {
  it('sıra numaralarını aday uuid’lerine, modelin sırasını koruyarak çevirir', () => {
    expect(indekslerdenIdlere([3, 0, 4], HAVUZ)).toEqual(['d', 'a', 'e'])
  })

  it('aralık dışı numaraları eler (model olmayan bir adayı “seçemez”)', () => {
    expect(indekslerdenIdlere([0, 5, 99, -1, 2], HAVUZ)).toEqual(['a', 'c'])
  })

  it('tamsayı olmayan numaraları eler', () => {
    expect(indekslerdenIdlere([1.5, 1, Number.NaN], HAVUZ)).toEqual(['b'])
  })

  it('tekrarları tekler', () => {
    expect(indekslerdenIdlere([2, 2, 2, 0], HAVUZ)).toEqual(['c', 'a'])
  })

  it('hepsi geçersizse boş döner (çağıran SQL’e düşer)', () => {
    expect(indekslerdenIdlere([10, 11], HAVUZ)).toEqual([])
  })

  it('gizlenmiş şarkı eşlemede geçse bile validateAiSelection onu durdurur', () => {
    // Katmanlar birbirinden bağımsız: eşleme kural bilmez, filtre bilir.
    const ids = indekslerdenIdlere([2, 0], HAVUZ)
    expect(ids).toContain('c')
    expect(validateAiSelection(ids, HAVUZ, ['c'], 5)).not.toContain('c')
  })
})

describe('kuratorNotunuTemizle — Liner Notes doğrulaması', () => {
  it('düzgün tek cümleyi kabul eder', async () => {
    const { kuratorNotunuTemizle } = await import('./gemini-client')
    expect(kuratorNotunuTemizle('  Gece boyunca akan,  yavaş bir seçki.  ')).toBe('Gece boyunca akan, yavaş bir seçki.')
  })
  it('ünlem, rakam, kısa ve uzun metni reddeder (uydurma istatistik riski sıfır)', async () => {
    const { kuratorNotunuTemizle } = await import('./gemini-client')
    expect(kuratorNotunuTemizle('Senin için harika bir liste!')).toBeNull()
    expect(kuratorNotunuTemizle('Bu listede 40 parça var, sakin.')).toBeNull()
    expect(kuratorNotunuTemizle('kısa')).toBeNull()
    expect(kuratorNotunuTemizle('a'.repeat(141))).toBeNull()
    expect(kuratorNotunuTemizle(undefined)).toBeNull()
  })
})
