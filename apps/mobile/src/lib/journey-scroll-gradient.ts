/**
 * Scroll-linked renk indeksi — web `scroll-gradient.ts` RN karşılığı.
 * `onScroll` + bölüm layout ölçümleri ile kullanılır.
 */

export interface JourneySectionLayout {
  /** Liste/scroll içindeki Y konumu */
  offsetY: number
  height: number
}

export function journeyColorIndexFromLayouts(
  scrollY: number,
  viewportHeight: number,
  sections: readonly JourneySectionLayout[],
): number {
  if (sections.length === 0) return 0
  if (sections.length === 1) return 0

  const center = scrollY + viewportHeight / 2
  const mids = sections.map((s) => s.offsetY + s.height / 2)

  if (center <= mids[0]!) return 0

  for (let i = 0; i < mids.length - 1; i++) {
    const aMid = mids[i]!
    const bMid = mids[i + 1]!
    if (center >= aMid && center <= bMid) {
      const span = bMid - aMid
      return span === 0 ? i : i + (center - aMid) / span
    }
  }

  return sections.length - 1
}
