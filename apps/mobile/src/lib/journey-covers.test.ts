import { describe, expect, it } from 'vitest'
import {
  barVisualWidth,
  buildMicroMilestones,
  computeJourneyPeaks,
  formatEraChapter,
} from './journey-covers'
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

describe('computeJourneyPeaks', () => {
  it('boş dizide sıfır döner', () => {
    expect(computeJourneyPeaks([])).toEqual({ newArtists: 0, plays: 0, variety: 0 })
  })

  it('tüm yılların uç değerlerini çıkarır', () => {
    const peaks = computeJourneyPeaks([
      mkYear({ newArtistCount: 5, playCount: 100, genreVariety: 12 }),
      mkYear({ newArtistCount: 20, playCount: 500, genreVariety: 30 }),
    ])
    expect(peaks).toEqual({ newArtists: 20, plays: 500, variety: 30 })
  })
})

describe('buildMicroMilestones', () => {
  const peaks = { newArtists: 20, plays: 500, variety: 30 }

  it('rekor yoksa boş döner', () => {
    expect(buildMicroMilestones(mkYear({ playCount: 10 }), peaks)).toEqual([])
  })

  it('gerçek rekorlara brutalist damga basar (en fazla 2)', () => {
    const m = buildMicroMilestones(
      mkYear({ newArtistCount: 20, playCount: 500, genreVariety: 30 }),
      peaks,
    )
    expect(m).toContain('TÜM ZAMANLARIN KEŞİF REKORU · 20 YENİ SANATÇI')
    expect(m).toContain('EN YOĞUN YILIN')
    expect(m.length).toBe(2)
  })

  it('çeşitlilik rekoru 20 altında damga almaz', () => {
    const lowVarietyPeaks = { newArtists: 0, plays: 0, variety: 15 }
    expect(
      buildMicroMilestones(mkYear({ genreVariety: 15 }), lowVarietyPeaks),
    ).toEqual([])
  })
})

describe('barVisualWidth', () => {
  it('sıfır payda minimum genişlik', () => {
    expect(barVisualWidth(0, 1)).toBe(16)
  })

  it('en büyük pay tam genişlik', () => {
    expect(barVisualWidth(1, 1)).toBe(100)
  })

  it('küçük paylar kaybolmaz', () => {
    expect(barVisualWidth(0.05, 1)).toBeGreaterThan(16)
  })
})

describe('formatEraChapter', () => {
  it('Türkçe başlık biçimlendirir', () => {
    expect(formatEraChapter('MAKSİMUM HACİM')).toBe('Maksimum Hacim')
  })
})
