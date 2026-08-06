import { describe, expect, it } from 'vitest'
import { canStoryAutoAdvance, storyDeckItemLayout } from './story-deck-policy'

describe('storyDeckItemLayout', () => {
  it('tam viewport offset hesaplar', () => {
    expect(storyDeckItemLayout(393, 2)).toEqual({ length: 393, offset: 786, index: 2 })
  })
})

describe('canStoryAutoAdvance', () => {
  it('reduced-motion kapalı', () => {
    expect(canStoryAutoAdvance(true, 6500, 0, 8)).toBe(false)
  })

  it('son kart ve kapalı autoAdvance', () => {
    expect(canStoryAutoAdvance(false, 6500, 0, 8)).toBe(true)
    expect(canStoryAutoAdvance(false, 0, 0, 8)).toBe(false)
    expect(canStoryAutoAdvance(false, 6500, 7, 8)).toBe(false)
  })
})
