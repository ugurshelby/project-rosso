import { describe, it, expect } from 'vitest'
// ⚠ `./packages` DEĞİL `./chronotype`: packages.ts, supabase.ts üzerinden
// react-native'i çeker ve RN'in index.js'i Flow sözdizimi kullandığı için
// Node test derleyicisinde parse edilemez. Saf mantık kendi modülünde.
import { deriveChronotype, CHRONOTYPE_LABEL, CHRONOTYPE_DESCRIPTION } from './chronotype'

/**
 * Kronotip türetimi — Zevkin ekranının kimlik kartını bu belirliyor
 * ("Gece Dinleyicisi" vb.).
 *
 * Dilim sınırları web `taste/page.tsx` ile AYNI olmalı:
 * gece 0-5 · sabah 6-11 · öğle 12-17 · akşam 18-23
 * Sapma olursa kullanıcı web'de "Gece", mobilde "Akşam" görür — aynı veriden
 * iki farklı kimlik, hata mesajı olmadan.
 */

const h = (hour: number, play_count: number) => ({ hour, play_count })

describe('deriveChronotype', () => {
  it('gece yoğunluğunu gece olarak okur (0-5)', () => {
    expect(deriveChronotype([h(1, 100), h(3, 80), h(14, 5)])).toBe('night')
  })

  it('sabah yoğunluğunu sabah olarak okur (6-11)', () => {
    expect(deriveChronotype([h(7, 90), h(9, 70), h(23, 5)])).toBe('morning')
  })

  it('öğle yoğunluğunu öğle olarak okur (12-17)', () => {
    expect(deriveChronotype([h(13, 60), h(16, 55), h(2, 4)])).toBe('noon')
  })

  it('akşam yoğunluğunu akşam olarak okur (18-23)', () => {
    expect(deriveChronotype([h(20, 120), h(22, 90), h(8, 10)])).toBe('evening')
  })

  it('DİLİM SINIRLARI: 5→gece, 6→sabah, 11→sabah, 12→öğle, 17→öğle, 18→akşam', () => {
    // Sınır saatleri tek tek — kaymış bir sınır kimliği tümüyle değiştirir.
    expect(deriveChronotype([h(5, 10)])).toBe('night')
    expect(deriveChronotype([h(6, 10)])).toBe('morning')
    expect(deriveChronotype([h(11, 10)])).toBe('morning')
    expect(deriveChronotype([h(12, 10)])).toBe('noon')
    expect(deriveChronotype([h(17, 10)])).toBe('noon')
    expect(deriveChronotype([h(18, 10)])).toBe('evening')
    expect(deriveChronotype([h(23, 10)])).toBe('evening')
  })

  it('veri yoksa null döner (uydurma kimlik ATAMAZ)', () => {
    expect(deriveChronotype([])).toBeNull()
    expect(deriveChronotype(null)).toBeNull()
    expect(deriveChronotype(undefined)).toBeNull()
  })

  it('hepsi sıfırsa null döner — "Gece" varsayılanına düşmez', () => {
    expect(deriveChronotype([h(0, 0), h(12, 0)])).toBeNull()
  })

  it('bozuk saat değerlerini yok sayar, çökmez', () => {
    const bad = [
      { hour: Number.NaN, play_count: 999 },
      h(20, 5),
    ]
    expect(deriveChronotype(bad)).toBe('evening')
  })

  it('her kronotipin etiketi ve açıklaması var (eksik metin = boş ekran)', () => {
    for (const key of ['night', 'morning', 'noon', 'evening'] as const) {
      expect(CHRONOTYPE_LABEL[key]).toBeTruthy()
      expect(CHRONOTYPE_DESCRIPTION[key]).toBeTruthy()
    }
  })
})
