import { describe, expect, it } from 'vitest'
import { journeyColorIndexFromLayouts } from './journey-scroll-gradient'

describe('journeyColorIndexFromLayouts', () => {
  it('boş listede 0 döner', () => {
    expect(journeyColorIndexFromLayouts(0, 800, [])).toBe(0)
  })

  it('viewport merkezine göre kesirli indeks üretir', () => {
    const sections = [
      { offsetY: 0, height: 400 },
      { offsetY: 400, height: 400 },
    ]
    const mid = journeyColorIndexFromLayouts(200, 400, sections)
    expect(mid).toBeGreaterThan(0)
    expect(mid).toBeLessThan(1)
  })
})
