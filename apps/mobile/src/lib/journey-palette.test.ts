import { describe, expect, it } from 'vitest'
import {
  applyYearCharacter,
  blendJourneyYearColors,
  eraLabelFromYear,
  getJourneyYearColors,
} from './journey-palette'
import type { JourneyYear } from './journey-types'

function mkYear(over: Partial<JourneyYear>): JourneyYear {
  return {
    year: 2023,
    playCount: 0,
    totalMinutes: 0,
    trackCount: 0,
    artistCount: 0,
    newArtistCount: 0,
    discoveryRate: 0,
    loyalty: 0,
    genreLabel: '',
    genreVariety: 0,
    dominantShare: 0,
    genreBreakdown: [],
    isBreakpoint: false,
    topTrack: null,
    ...over,
  }
}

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

describe('getJourneyYearColors', () => {
  it('vurgu beyaz metinle WCAG AA geçer', () => {
    for (let i = 0; i < 7; i++) {
      const c = getJourneyYearColors(i, 7)
      expect(contrast('#FFFFFF', c.accent)).toBeGreaterThanOrEqual(4.5)
    }
  })
})

describe('blendJourneyYearColors', () => {
  const palettes = [0, 1, 2].map((i) => getJourneyYearColors(i, 3))

  it('kesirli indekste karıştırır', () => {
    const mid = blendJourneyYearColors(0.5, palettes)
    expect(mid.from).not.toBe(palettes[0]!.from)
    expect(mid.from).not.toBe(palettes[1]!.from)
  })
})

describe('eraLabelFromYear', () => {
  it('en yoğun yıla MAKSİMUM HACİM der', () => {
    expect(eraLabelFromYear(mkYear({ playCount: 30_000 }), 30_000)).toBe('PEAK VOLUME')
  })
})

describe('applyYearCharacter', () => {
  it('farklı keşif ve yoğunluk sinyalleriyle WCAG AA kontrastını korur', () => {
    for (let i = 0; i < 5; i++) {
      const base = getJourneyYearColors(i, 5)
      const testCases = [
        { intensity: 1.0, discovery: 0.9, spread: 0.8 },
        { intensity: 0.2, discovery: 0.1, spread: 0.2 },
        { intensity: 0.5, discovery: 0.5, spread: 0.5 },
      ]
      for (const tc of testCases) {
        const charColors = applyYearCharacter(base, tc)
        expect(contrast('#FFFFFF', charColors.accent)).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
})
