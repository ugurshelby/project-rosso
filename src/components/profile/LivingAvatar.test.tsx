import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { LivingAvatar, PALETTES } from './LivingAvatar'
import type { Mood } from './LivingAvatar'

const MOODS: Mood[] = ['Electric Indie', 'Midnight Jazz', 'Neon Pop', 'Lo-fi Dawn']

describe('LivingAvatar', () => {
  it('renders all four moods with an accessible label', () => {
    for (const mood of MOODS) {
      const { getByRole, unmount } = render(<LivingAvatar mood={mood} />)
      const img = getByRole('img')
      expect(img.getAttribute('aria-label')).toContain(mood)
      unmount()
    }
  })

  it('maps mood to its palette via CSS custom properties', () => {
    const { getByRole } = render(<LivingAvatar mood="Electric Indie" />)
    const style = getByRole('img').getAttribute('style') ?? ''
    expect(style).toContain(PALETTES['Electric Indie'].blobA)
  })

  it('clamps liveliness into the 0.4–2 range', () => {
    const { getByRole } = render(<LivingAvatar mood="Neon Pop" liveliness={9} />)
    const style = getByRole('img').getAttribute('style') ?? ''
    expect(style).toContain('--anim-speed: 2')
  })

  it('exposes a palette for every mood', () => {
    expect(Object.keys(PALETTES)).toHaveLength(4)
  })
})
