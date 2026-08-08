import type { JourneySectionLayout } from './journey-scroll-gradient'
import { journeyColorIndexFromLayouts } from './journey-scroll-gradient'
import type { JourneyYear } from './journey-types'
import type { JourneyYearColors } from './journey-palette'
import { blendJourneyYearColors } from './journey-palette'

/** FlatList performans profili — ağır kapak yükü (MJ-5). */
export const JOURNEY_YEAR_LIST_PERF = {
  initialNumToRender: 2,
  maxToRenderPerBatch: 2,
  windowSize: 5,
  removeClippedSubviews: true,
} as const

export function journeyChromeOffset(
  topInset: number,
  railOffset: number,
  extra = 16,
): number {
  return topInset + railOffset + extra
}

export function journeyImmersivePadding(
  chromeTop: number,
  railOffset: number,
  bottomInset: number,
  bottomExtra = 64,
): { paddingTop: number; paddingBottom: number } {
  return {
    paddingTop: chromeTop + railOffset,
    paddingBottom: bottomInset + bottomExtra,
  }
}

export function journeyScrollOffsetForYear(
  layout: JourneySectionLayout,
  chromeOffset: number,
): number {
  return Math.max(0, layout.offsetY - chromeOffset)
}

export function shouldRenderJourneyShift(
  breakpointYear: JourneyYear | null,
  prevOfBreak: JourneyYear | null,
  breakPalettes: { from: JourneyYearColors; to: JourneyYearColors } | null,
): boolean {
  return Boolean(breakpointYear && prevOfBreak && breakPalettes)
}

export function averageMeasuredHeight(heights: readonly number[]): number {
  if (heights.length === 0) return 900
  const sum = heights.reduce((s, h) => s + h, 0)
  return sum / heights.length
}

/** Ölçülen yüksekliklerden kümülatif bölüm layout'ları. */
export function journeyLayoutsFromHeights(
  heights: readonly number[],
  headerHeight: number,
): JourneySectionLayout[] {
  let y = headerHeight
  return heights.map((height) => {
    const layout = { offsetY: y, height }
    y += height
    return layout
  })
}

export function journeyColorIndexFromEstimate(
  scrollY: number,
  viewportHeight: number,
  sectionCount: number,
  headerHeight: number,
  avgItemHeight: number,
  reduced: boolean,
): number {
  if (sectionCount <= 0) return 0
  if (sectionCount === 1) return 0
  const center = scrollY + viewportHeight / 2 - headerHeight
  const raw = center / Math.max(avgItemHeight, 1)
  const clamped = Math.max(0, Math.min(sectionCount - 1, raw))
  return reduced ? Math.round(clamped) : clamped
}

export function resolveJourneyScrollColors(
  scrollY: number,
  viewportHeight: number,
  layouts: readonly JourneySectionLayout[],
  paletteArray: readonly JourneyYearColors[],
  headerHeight: number,
  avgItemHeight: number,
  sectionCount: number,
  reduced: boolean,
): JourneyYearColors {
  if (paletteArray.length === 0) {
    return blendJourneyYearColors(0, paletteArray)
  }

  let index: number
  if (layouts.length >= 2) {
    index = journeyColorIndexFromLayouts(scrollY, viewportHeight, layouts)
    if (reduced) index = Math.round(index)
  } else {
    index = journeyColorIndexFromEstimate(
      scrollY,
      viewportHeight,
      sectionCount,
      headerHeight,
      avgItemHeight,
      reduced,
    )
  }

  if (reduced) {
    const discrete = paletteArray[Math.min(paletteArray.length - 1, Math.max(0, Math.round(index)))]!
    return discrete
  }

  return blendJourneyYearColors(index, paletteArray)
}

/** Immersive modda alt sekme gizlenir — `useImmersiveTabBar` sözleşmesi (MJ-6). */
export function shouldHideTabBarInImmersive(immersiveActive: boolean): boolean {
  return immersiveActive
}

/** Uzun şarkı adı podyumda clamp ile taşmaz (MJ-6). */
export function podiumTitleLineClamp(): { numberOfLines: number; minWidth: number } {
  return { numberOfLines: 2, minWidth: 0 }
}
