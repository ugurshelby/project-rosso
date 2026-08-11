import { describe, it, expect } from 'vitest'
import { MOOD_COVER_SLUG, moodCoverUri } from './mood-cover-art'

describe('MOOD_COVER_SLUG', () => {
  it('web sözlüğüyle 10 mood için birebir aynı', () => {
    // ⚠ web `src/lib/analytics/mood-cover-art.ts`'ten ELLE kopyalandı
    // (mobil web'in server-only olmayan bir modülünü import edemez).
    // Ayrışırsa aynı mood iki platformda farklı kapak gösterir.
    expect(MOOD_COVER_SLUG).toEqual({
      gece3: 'stormbearer',
      gecesurus: 'neon-drifter',
      su_siralar: 'cloud-spiral-staircase',
      gunduz: 'firehearted',
      sabah: 'twilight-seeker',
      odak: 'quiet-minimalist',
      takinti: 'analog-collector',
      dagittik_galiba: 'purple-flower-red-background',
      kesif: 'pastel-pink-ringed-planet',
      arsiv: 'memory-collector',
    })
  })
})

describe('moodCoverUri', () => {
  it('web base + vibe-cards yolu üretir', () => {
    expect(moodCoverUri('gece3', 'https://app.example.com')).toBe(
      'https://app.example.com/vibe-cards/stormbearer.webp',
    )
  })

  it('sondaki slash temizler', () => {
    expect(moodCoverUri('odak', 'https://app.example.com/')).toBe(
      'https://app.example.com/vibe-cards/quiet-minimalist.webp',
    )
  })
})
