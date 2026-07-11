import { describe, expect, it } from 'vitest'
import { getJourneyYearColors } from './palette'

/** WCAG bağıl parlaklık (sRGB). */
function luminance(hex: string): number {
  const h = hex.replace('#', '')
  const ch = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * ch[0]! + 0.7152 * ch[1]! + 0.0722 * ch[2]!
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi! + 0.05) / (lo! + 0.05)
}

const TOTAL = 7 // Efendim: 2020–2026

describe('Journey paleti', () => {
  /**
   * Bu testin varlık sebebi: ilk taslakta parlak tonlar (#F43F5E, #2DD4BF)
   * seçmiştim, göze güzel geliyordu — ölçünce beyaz metinle 1.9:1 çıktı.
   * Okunmuyordu. Göz kararı YETMİYOR.
   */
  it('her yılın vurgusu beyaz metinle WCAG AA geçer (>=4.5:1)', () => {
    for (let i = 0; i < TOTAL; i++) {
      const c = getJourneyYearColors(i, TOTAL)
      expect(
        contrast('#FFFFFF', c.accent),
        `yıl ${i} vurgusu (${c.accent}) okunmuyor`,
      ).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('her yılın arka planı beyaz metinle WCAG AA geçer', () => {
    for (let i = 0; i < TOTAL; i++) {
      const c = getJourneyYearColors(i, TOTAL)
      expect(contrast('#FFFFFF', c.from)).toBeGreaterThanOrEqual(4.5)
      expect(contrast('#FFFFFF', c.to)).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('renk yolculuk boyunca DEĞİŞİR (türe değil, evreye bağlı)', () => {
    const first = getJourneyYearColors(0, TOTAL)
    const last = getJourneyYearColors(TOTAL - 1, TOTAL)
    expect(first.from).not.toBe(last.from)
    expect(first.accent).not.toBe(last.accent)
  })

  it('evre adı yolculuk boyunca ilerler: Sessizlik → Açlık → Yerleşme', () => {
    const eras = Array.from({ length: TOTAL }, (_, i) => getJourneyYearColors(i, TOTAL).era)
    expect(eras[0]).toBe('Sessizlik')
    expect(eras[TOTAL - 1]).toBe('Yerleşme')
    expect(eras).toContain('Açlık')
  })

  it('evre adı asla melez olmaz (interpolasyon "Açlıerleşme" üretmez)', () => {
    for (let i = 0; i < 40; i++) {
      const era = getJourneyYearColors(i, 40).era
      expect(['Sessizlik', 'Açlık', 'Yerleşme']).toContain(era)
    }
  })

  it('tek yıllık kullanıcıda çökmez ve "Sessizlik" demez', () => {
    const c = getJourneyYearColors(0, 1)
    expect(c.from).toMatch(/^#[0-9a-f]{6}$/i)
    expect(c.era).not.toBe('Sessizlik') // tek yılı olana "sessizdin" demek yanlış
  })

  it('sınır dışı index güvenli (kırpılır)', () => {
    expect(getJourneyYearColors(-5, TOTAL).from).toMatch(/^#[0-9a-f]{6}$/i)
    expect(getJourneyYearColors(999, TOTAL).from).toMatch(/^#[0-9a-f]{6}$/i)
  })

  it('hep geçerli hex üretir', () => {
    for (let i = 0; i < TOTAL; i++) {
      const c = getJourneyYearColors(i, TOTAL)
      for (const v of [c.from, c.to, c.accent]) {
        expect(v).toMatch(/^#[0-9a-f]{6}$/i)
      }
    }
  })
})
