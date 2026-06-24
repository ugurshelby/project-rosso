// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { deriveArchetype } from './queries'
import { GENRE_PALETTES } from '@/components/profile/LivingAvatar'

describe('deriveArchetype', () => {
  it('maps jazz to Midnight Jazz mood', () => {
    const out = deriveArchetype({ hour: 23, playCount: 10 }, 'Jazz')
    expect(out.mood).toBe('Midnight Jazz')
  })

  it('maps pop/dance to Neon Pop mood', () => {
    expect(deriveArchetype({ hour: 14, playCount: 5 }, 'Pop').mood).toBe('Neon Pop')
  })

  it('maps indie/evening to Electric Indie', () => {
    expect(deriveArchetype({ hour: 19, playCount: 5 }, 'Indie Rock').mood).toBe('Electric Indie')
  })

  it('maps late-night ambient to Lo-fi Dawn', () => {
    expect(deriveArchetype({ hour: 2, playCount: 5 }, 'Ambient').mood).toBe('Lo-fi Dawn')
  })

  it('falls back to a valid mood when data is missing', () => {
    const out = deriveArchetype(null, null)
    expect(out.archetype.length).toBeGreaterThan(0)
    expect(Object.keys(GENRE_PALETTES).length).toBeGreaterThan(0)
  })
})
