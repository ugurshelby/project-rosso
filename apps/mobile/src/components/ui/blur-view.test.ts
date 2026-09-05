import { describe, expect, it } from 'vitest'
import { getAndroidGlassFallback } from './blur-fallback'

describe('getAndroidGlassFallback', () => {
  it('returns clean dark rgba for dark tint modes', () => {
    expect(getAndroidGlassFallback('dark')).toBe('rgba(18, 16, 26, 0.88)')
    expect(getAndroidGlassFallback('systemUltraThinMaterialDark')).toBe('rgba(18, 16, 26, 0.88)')
    expect(getAndroidGlassFallback('systemChromeMaterialDark')).toBe('rgba(18, 16, 26, 0.88)')
  })

  it('returns clean light rgba for light tint modes', () => {
    expect(getAndroidGlassFallback('light')).toBe('rgba(255, 255, 255, 0.85)')
    expect(getAndroidGlassFallback('extraLight')).toBe('rgba(255, 255, 255, 0.85)')
    expect(getAndroidGlassFallback('systemThinMaterialLight')).toBe('rgba(255, 255, 255, 0.85)')
  })

  it('returns prominent dark glass for prominent tint', () => {
    expect(getAndroidGlassFallback('prominent')).toBe('rgba(26, 23, 37, 0.94)')
  })

  it('defaults to dark glass for undefined or custom tint', () => {
    expect(getAndroidGlassFallback(undefined as any)).toBe('rgba(18, 16, 26, 0.88)')
  })
})
