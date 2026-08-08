import { describe, it, expect } from 'vitest'
import { coverFallback } from './cover-fallback'

/**
 * Deterministik kapak üretimi (dashboard §3.7).
 *
 * Kritik özellik: "aynı şarkı her zaman aynı kapağı alır." Bu bozulursa
 * kullanıcı listeyi her açtığında kapaklar değişir — hata mesajı çıkmaz,
 * sadece uygulama güvenilmez görünür.
 */

describe('coverFallback', () => {
  it('DETERMİNİSTİK: aynı girdi her zaman aynı kapağı verir', () => {
    const a = coverFallback('Pyramid Song', 'Radiohead')
    const b = coverFallback('Pyramid Song', 'Radiohead')
    expect(a.colors).toEqual(b.colors)
    expect(a.initial).toBe(b.initial)
  })

  it('farklı şarkılar farklı kapak alır', () => {
    const a = coverFallback('Pyramid Song', 'Radiohead')
    const b = coverFallback('Karma Police', 'Radiohead')
    expect(a.colors).not.toEqual(b.colors)
  })

  it('aynı adlı farklı sanatçılar ayrışır (subtitle hash’e karışır)', () => {
    const a = coverFallback('Hold On', 'Artist A')
    const b = coverFallback('Hold On', 'Artist B')
    expect(a.colors).not.toEqual(b.colors)
  })

  it('geçerli hex renk üretir (RN LinearGradient hsl() string’i güvenilir işlemez)', () => {
    const { colors } = coverFallback('Test', 'Artist')
    expect(colors).toHaveLength(2)
    for (const c of colors) {
      expect(c).toMatch(/^#[0-9a-f]{6}$/i)
    }
  })

  it('Türkçe baş harfi doğru büyütür (i → İ, ı değil)', () => {
    // toUpperCase() 'i' harfini 'I' yapar — Türkçe'de yanlış.
    expect(coverFallback('istanbul').initial).toBe('İ')
    expect(coverFallback('ırmak').initial).toBe('I')
  })

  it('boş başlıkta çökmez, nokta işareti kullanır', () => {
    expect(coverFallback('').initial).toBe('·')
    expect(coverFallback('   ').initial).toBe('·')
  })

  it('subtitle verilmese de çalışır', () => {
    const r = coverFallback('Sadece Başlık')
    expect(r.colors).toHaveLength(2)
    expect(r.initial).toBe('S')
  })
})
