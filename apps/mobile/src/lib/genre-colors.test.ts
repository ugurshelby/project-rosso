import { describe, it, expect } from 'vitest'
import { getGenreColor } from './genre-colors'
import { categoryColors, dataRamp } from '@/theme/tokens'

/**
 * Tür → renk (dashboard §3.6).
 *
 * Kural: ana türler SABİT altı renkten birini alır; tabloda olmayanlar mor
 * yoğunluk rampasına düşer. Arayüz tek renkli kalmalı — bu bozulursa ekranda
 * 60+ rastgele renk belirir.
 */

describe('getGenreColor', () => {
  it('ana türler sabit kategori rengini alır', () => {
    expect(getGenreColor('hip-hop')).toBe(categoryColors.hiphop)
    expect(getGenreColor('pop')).toBe(categoryColors.pop)
    expect(getGenreColor('rock')).toBe(categoryColors.rock)
  })

  it('TR ve EN yazımlar aynı rengi verir', () => {
    expect(getGenreColor('elektronik')).toBe(getGenreColor('electronic'))
    expect(getGenreColor('alternatif')).toBe(getGenreColor('alternative'))
  })

  it('büyük/küçük harf ve boşluk fark etmez', () => {
    expect(getGenreColor('  HIP-HOP  ')).toBe(getGenreColor('hip-hop'))
  })

  it('bileşik adlarda EN UZUN eşleşme kazanır', () => {
    // "alternative rock" hem "rock" hem "alternative" içerir; daha uzun olan
    // "alternative" kazanmalı ki tür ailesi doğru okunsun.
    expect(getGenreColor('alternative rock')).toBe(categoryColors.alternatif)
  })

  it('tabloda olmayan tür mor rampasına düşer (rastgele renk DEĞİL)', () => {
    const c = getGenreColor('vaporwave')
    expect(dataRamp).toContain(c)
  })

  it('DETERMİNİSTİK: aynı tür her çağrıda aynı rengi verir', () => {
    expect(getGenreColor('vaporwave')).toBe(getGenreColor('vaporwave'))
  })

  it('canlıdaki gerçek türler için renk üretir, çökmez', () => {
    // user_stats_pkg'den ölçülen gerçek tür adları (2026-08-04).
    const real = ['hip-hop', 'pop', 'alternatif', 'rock', 'trap', 'elektronik',
      'folk', 'r&b', 'metal', 'ambient', 'film müzikleri', 'türk halk müziği']
    for (const g of real) {
      expect(getGenreColor(g)).toMatch(/^(#[0-9a-f]{6}|rgba\()/i)
    }
  })
})
