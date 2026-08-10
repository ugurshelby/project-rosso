import { describe, expect, it } from 'vitest'
import { MOOD_TINTS as mobileTints } from '../../apps/mobile/src/lib/mood-tints'
import { MOOD_TINTS as webTints } from './mood-tints'

describe('mood-tints web ↔ mobil senkronu', () => {
  it('MOOD_TINTS değerleri birebir aynı', () => {
    expect(mobileTints).toEqual(webTints)
  })
})
