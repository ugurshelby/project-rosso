import { describe, expect, it } from 'vitest'
import {
  cleanTitle,
  primaryArtist,
  searchVariants,
  transliterateTr,
  ytSearchVariants,
} from './normalize'

/**
 * Arama normalleştirmesi (NotebookLM raporu §1).
 *
 * Örneklerin ÇOĞU canlı kataloğumuzdan alındı (2026-07-12) — uydurma değil.
 */

describe('cleanTitle', () => {
  it('feat. ekini atar', () => {
    // Canlı örnek
    expect(cleanTitle('Beat Take 1 (feat. Ghostface Killah)')).toBe('Beat Take 1')
    expect(cleanTitle('Ay ft. Taha')).toBe('Ay')
    expect(cleanTitle('Song featuring X')).toBe('Song')
  })

  it('remaster/sürüm etiketlerini atar', () => {
    // Canlı örnek
    expect(cleanTitle('Soldier Of Fortune - 2009 Digital Remaster')).toBe(
      'Soldier Of Fortune',
    )
    expect(cleanTitle('Wonderwall - Remastered')).toBe('Wonderwall')
    expect(cleanTitle('Creep (Acoustic Version)')).toBe('Creep')
    expect(cleanTitle('Song (Live)')).toBe('Song')
    expect(cleanTitle('Track (Radio Edit)')).toBe('Track')
  })

  it('yalnız yıl içeren parantezi atar', () => {
    expect(cleanTitle('Halo (2011)')).toBe('Halo')
  })

  /**
   * EN KRİTİK TEST. Canlı örnek: "dünya çok güzel olacak (söz sana)".
   * Parantez var ama SÜRÜM ETİKETİ DEĞİL — şarkının adının parçası.
   * Kör bir "parantezleri sil" kuralı bu şarkıyı BOZARDI.
   */
  it('anlamlı parantezi SİLMEZ (sürüm etiketi değilse dokunmaz)', () => {
    expect(cleanTitle('dünya çok güzel olacak (söz sana)')).toBe(
      'dünya çok güzel olacak (söz sana)',
    )
    expect(cleanTitle('Ankarayı Bu Gece Sallamaz Mıyım?')).toBe(
      'Ankarayı Bu Gece Sallamaz Mıyım?',
    )
  })

  it('temiz başlığı DEĞİŞTİRMEZ (idempotent)', () => {
    for (const t of ['Ceviz Ağacı', 'Lütfen', 'İçine At', 'Sürtük']) {
      expect(cleanTitle(t)).toBe(t)
    }
    expect(cleanTitle(cleanTitle('Song (Live)'))).toBe('Song')
  })

  /** Temizlik sonucu boşsa girdi korunur — şarkıyı kaybetmektense kirli ara. */
  it('temizlik her şeyi silerse GİRDİYİ KORUR', () => {
    expect(cleanTitle('(Live)')).toBe('(Live)')
    expect(cleanTitle('')).toBe('')
  })
})

describe('primaryArtist', () => {
  it('ikincil sanatçıları atar', () => {
    expect(primaryArtist('Elyas & Taha')).toBe('Elyas')
    expect(primaryArtist('Mavi Gri, Ezhel')).toBe('Mavi Gri')
    expect(primaryArtist('A feat. B')).toBe('A')
    expect(primaryArtist('A vs. B')).toBe('A')
  })

  it('tek sanatçıyı bozmaz', () => {
    expect(primaryArtist('Cem Karaca')).toBe('Cem Karaca')
    expect(primaryArtist('Şahıs')).toBe('Şahıs')
  })
})

describe('transliterateTr', () => {
  it('Türkçe karakterleri ASCII yapar', () => {
    expect(transliterateTr('Vazgeçtim Senden')).toBe('Vazgectim Senden')
    expect(transliterateTr('İçine At')).toBe('Icine At')
    expect(transliterateTr('Ceviz Ağacı')).toBe('Ceviz Agaci')
  })

  it('ASCII metni bozmaz', () => {
    expect(transliterateTr('Nightcall')).toBe('Nightcall')
  })
})

describe('searchVariants — kademeli arama', () => {
  /**
   * ⚠ Rapor "Türkçe karakterleri transliterate et" dedi. KÖRÜ KÖRÜNE UYGULAMADIM:
   * Spotify Türkçe destekliyor; "Vazgeçtim" → "Vazgectim" doğru eşleşmeyi BOZABİLİR.
   * Bu yüzden HAM sorgu ÖNCE gelir, transliterasyon SON ÇAREdir.
   */
  it('HAM sorgu ilk sırada — Türkçe karakterler korunur', () => {
    const v = searchVariants('Vazgeçtim Senden', 'Mavi Gri')
    expect(v[0]).toBe('track:Vazgeçtim Senden artist:Mavi Gri')
    expect(v[0]).toContain('ç') // transliterate EDİLMEDİ
  })

  it('transliterasyon SON sırada (son çare)', () => {
    const v = searchVariants('Vazgeçtim Senden', 'Mavi Gri')
    expect(v[v.length - 1]).toContain('Vazgectim')
  })

  it('kirli başlık için temiz varyant üretir', () => {
    const v = searchVariants('Soldier Of Fortune - 2009 Digital Remaster', 'Deep Purple')
    expect(v.some((q) => q.includes('track:Soldier Of Fortune artist:'))).toBe(true)
  })

  it('Spotify alan operatörlerini kullanır (rapor protokolü)', () => {
    const v = searchVariants('Nightcall', 'Kavinsky')
    expect(v[0]).toBe('track:Nightcall artist:Kavinsky')
  })

  /** Aynı sorgu iki kez atılırsa boşuna kota yakılır. */
  it('temiz ASCII başlıkta TEK varyant üretir (kota israfı yok)', () => {
    expect(searchVariants('Nightcall', 'Kavinsky')).toHaveLength(1)
  })

  it('sanatçısız da çalışır', () => {
    expect(searchVariants('Solo', '')).toEqual(['track:Solo'])
  })
})

describe('ytSearchVariants', () => {
  /** Rapor: YouTube'da alan operatörü (`track:`) çalışmaz — düz metin. */
  it('alan operatörü KULLANMAZ (YT düz metin arar)', () => {
    const v = ytSearchVariants('Nightcall', 'Kavinsky')
    expect(v[0]).toBe('Kavinsky Nightcall')
    expect(v[0]).not.toContain('track:')
  })

  it('kirli başlığı temizler', () => {
    const v = ytSearchVariants('Beat Take 1 (feat. Ghostface Killah)', 'The Neighbourhood')
    expect(v.some((q) => q === 'The Neighbourhood Beat Take 1')).toBe(true)
  })
})
