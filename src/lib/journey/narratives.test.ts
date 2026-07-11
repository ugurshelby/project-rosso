import { describe, expect, it } from 'vitest'
import { assembleJourneyNarrative, NARRATIVE_MODULES } from './narratives'

describe('assembleJourneyNarrative', () => {
  it('assembles intro + core + ending', () => {
    const result = assembleJourneyNarrative(
      'searching',
      'stormy',
      'selective',
      'transformation',
    )

    expect(result.parts.intro).toBe(NARRATIVE_MODULES.intro.transformation)
    expect(result.parts.core).toBe(NARRATIVE_MODULES.core.searching_stormy)
    expect(result.parts.ending).toBe(NARRATIVE_MODULES.ending.selective)
    expect(result.narrative).toBe(
      `${result.parts.intro} ${result.parts.core} ${result.parts.ending}`,
    )
  })

  it('produces 256 unique combinations', () => {
    const careers = ['focused', 'chaotic', 'static', 'searching'] as const
    const loves = ['stormy', 'peaceful', 'lone_wolf', 'complicated'] as const
    const socials = ['lone_ranger', 'crowded', 'safe_harbor', 'selective'] as const
    const vibes = ['transformation', 'struggle', 'pause', 'discovery'] as const

    const texts = new Set<string>()
    for (const career of careers) {
      for (const love of loves) {
        for (const social of socials) {
          for (const vibe of vibes) {
            texts.add(assembleJourneyNarrative(career, love, social, vibe).narrative)
          }
        }
      }
    }
    expect(texts.size).toBe(256)
  })
})
