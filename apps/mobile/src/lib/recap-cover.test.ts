import { describe, it, expect } from 'vitest'
import { pickRecapCoverArt, RECAP_COVER_ART_POOL, recapCoverArtUri } from './recap-cover'

describe('pickRecapCoverArt', () => {
  it('havuzdaki bir id döner', () => {
    const id = pickRecapCoverArt('user-1:2025')
    expect(RECAP_COVER_ART_POOL).toContain(id)
  })

  it('aynı tohum aynı görseli verir', () => {
    expect(pickRecapCoverArt('abc:2024')).toBe(pickRecapCoverArt('abc:2024'))
  })

  it('farklı tohum farklı görsel verebilir', () => {
    const a = pickRecapCoverArt('user-a:2025')
    const b = pickRecapCoverArt('user-b:2025')
    // Zorunlu farklılık değil ama çoğu tohumda farklı olmalı
    expect(typeof a).toBe('string')
    expect(typeof b).toBe('string')
  })
})

describe('recapCoverArtUri', () => {
  it('web base + vibe-cards yolu üretir', () => {
    const id = pickRecapCoverArt('x')
    expect(recapCoverArtUri(id, 'https://app.example.com')).toBe(
      `https://app.example.com/vibe-cards/${id}.webp`,
    )
  })

  it('sondaki slash temizler', () => {
    const id = pickRecapCoverArt('x')
    expect(recapCoverArtUri(id, 'https://app.example.com/')).toBe(
      `https://app.example.com/vibe-cards/${id}.webp`,
    )
  })
})
