import { describe, expect, it } from 'vitest'
import { displayTrackTitle } from './journey-display-title'
import {
  averageMeasuredHeight,
  journeyChromeOffset,
  journeyColorIndexFromEstimate,
  journeyImmersivePadding,
  journeyLayoutsFromHeights,
  journeyScrollOffsetForYear,
  podiumTitleLineClamp,
  resolveJourneyScrollColors,
  shouldHideTabBarInImmersive,
  shouldRenderJourneyShift,
} from './journey-immersive-scroll'
import { getJourneyYearColors } from './journey-palette'
import { journeyYearToRow } from './journey-parse'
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

describe('MJ-6 journey immersive validation', () => {
  it('uzun şarkı adı displayTrackTitle ile kısalır', () => {
    const long =
      'Mevsim Olmayan Mekanlar V: Unutulanlar ve Kayıp Anıların Hikayesi Devam Eder'
    const short = displayTrackTitle(long)
    expect(short.length).toBeLessThan(long.length)
    expect(podiumTitleLineClamp().numberOfLines).toBe(2)
  })

  it('chapter rail scroll hedefi chrome offset ile hesaplanır', () => {
    const layout = { offsetY: 1200, height: 800 }
    const offset = journeyScrollOffsetForYear(layout, journeyChromeOffset(44, 52, 16))
    expect(offset).toBe(1200 - 44 - 52 - 16)
  })

  it('kırılma yoksa shift bölümü basılmaz', () => {
    expect(shouldRenderJourneyShift(null, null, null)).toBe(false)
    expect(
      shouldRenderJourneyShift(mkYear({ isBreakpoint: true }), null, {
        from: getJourneyYearColors(0, 2),
        to: getJourneyYearColors(1, 2),
      }),
    ).toBe(false)
  })

  it('immersive çıkışta tab bar geri gelir sözleşmesi', () => {
    expect(shouldHideTabBarInImmersive(true)).toBe(true)
    expect(shouldHideTabBarInImmersive(false)).toBe(false)
  })

  it('JourneyYearsScreen satır dönüşümü bozulmadı', () => {
    const row = journeyYearToRow(mkYear({ year: 2024, playCount: 500 }), [])
    expect(row.year).toBe(2024)
    expect(row.play_count).toBe(500)
  })

  it('safe-area padding alt inset içerir', () => {
    const pad = journeyImmersivePadding(100, 52, 34, 64)
    expect(pad.paddingTop).toBe(152)
    expect(pad.paddingBottom).toBe(98)
  })
})

describe('MJ-5 scroll color helpers', () => {
  const palettes = [0, 1, 2].map((i) => getJourneyYearColors(i, 3))

  it('reduced-motion renk snap — paletten diskret seçim', () => {
    const idx = journeyColorIndexFromEstimate(500, 800, 3, 600, 900, true)
    const colors = resolveJourneyScrollColors(500, 800, [], palettes, 600, 900, 3, true)
    const discrete = palettes[idx]!
    expect(colors.from).toBe(discrete.from)
    expect(colors.to).toBe(discrete.to)
  })

  it('ölçülen yüksekliklerden layout üretir', () => {
    const layouts = journeyLayoutsFromHeights([400, 500], 600)
    expect(layouts[0]?.offsetY).toBe(600)
    expect(layouts[1]?.offsetY).toBe(1000)
  })

  it('ortalama yükseklik boşta varsayılan', () => {
    expect(averageMeasuredHeight([])).toBe(900)
    expect(averageMeasuredHeight([400, 600])).toBe(500)
  })

  it('tahmini indeks reduced modda yuvarlanır', () => {
    expect(journeyColorIndexFromEstimate(500, 800, 4, 600, 500, true)).toBe(1)
  })
})
