import { describe, expect, it } from 'vitest'
import { displayTrackTitle, formatPlayedAt } from './journey-display-title'

describe('displayTrackTitle', () => {
  it('Roma rakamlı seri önekini keser', () => {
    expect(displayTrackTitle('Mevsim Olmayan Mekanlar V: Unutulanlar')).toBe('Unutulanlar')
  })

  it('seri kalıbı olmayan iki noktayı kesmez', () => {
    expect(displayTrackTitle('Blade Runner: Tears in Rain')).toBe('Blade Runner: Tears in Rain')
  })

  it('kesim sonrası çok kısaysa tam başlığı korur', () => {
    expect(displayTrackTitle('Bölüm 2: Ay')).toBe('Bölüm 2: Ay')
  })
})

describe('formatPlayedAt', () => {
  it('ISO tarihi Türkçe biçimlendirir', () => {
    const s = formatPlayedAt('2026-03-15T12:00:00Z')
    expect(s).toMatch(/2026/)
    expect(s.length).toBeGreaterThan(0)
  })

  it('boş ISO boş döner', () => {
    expect(formatPlayedAt('')).toBe('')
  })
})
