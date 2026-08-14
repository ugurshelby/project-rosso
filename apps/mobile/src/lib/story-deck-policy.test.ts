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

  /* K4 (2026-08-14) — basılı tutunca duraklama. */
  it('basılı tutulurken ilerlemez', () => {
    expect(canStoryAutoAdvance(false, 6500, 0, 8, true)).toBe(false)
  })

  it('parmak kalkınca yeniden ilerler', () => {
    expect(canStoryAutoAdvance(false, 6500, 0, 8, false)).toBe(true)
  })

  it('paused varsayılanı eski davranışı korur', () => {
    // Parametre sonda ve varsayılanlı — mevcut çağrılar kırılmadı.
    expect(canStoryAutoAdvance(false, 6500, 0, 8)).toBe(true)
  })

  it('duraklama diğer kapıları GEÇERSİZ KILMAZ', () => {
    // Duraklama kalksa bile reduced-motion hâlâ kapatır.
    expect(canStoryAutoAdvance(true, 6500, 0, 8, false)).toBe(false)
  })
})
