import { describe, it, expect, vi } from 'vitest'
import { resolveGenrePalette, GENRE_PALETTES } from './LivingAvatar'

// Three.js + R3F ortam bağımlılığı: sadece pure logic test edilir
vi.mock('@react-three/fiber', () => ({ Canvas: () => null, useFrame: () => {} }))
vi.mock('three', () => {
  const Color = vi.fn().mockImplementation(() => ({ r: 0, g: 0, b: 0, copy: vi.fn(), clone: vi.fn().mockReturnThis() }))
  const Vector3 = vi.fn().mockImplementation(() => ({}))
  return { Color, Vector3, ShaderMaterial: vi.fn() }
})

describe('resolveGenrePalette', () => {
  it('null genre → Deep Ocean / Coastal Sand fallback (navy blue tones)', () => {
    const palette = resolveGenrePalette(null)
    expect(palette.colorBase.toLowerCase()).toBe('#1b3a6b')
  })

  it('undefined genre → Deep Ocean fallback', () => {
    const palette = resolveGenrePalette(undefined)
    expect(palette.colorBase.toLowerCase()).toBe('#1b3a6b')
  })

  it('bilinen genre → doğru paleti döndürür', () => {
    const palette = resolveGenrePalette('Jazz')
    expect(palette.colorBase).toBe(GENRE_PALETTES['Jazz'].colorBase)
  })

  it('büyük/küçük harf farklılığı → yine bulur', () => {
    const palette = resolveGenrePalette('electronic')
    expect(palette.colorBase).toBe(GENRE_PALETTES['Electronic'].colorBase)
  })

  it('bilinmeyen genre → Deep Ocean fallback', () => {
    const palette = resolveGenrePalette('Quantum Trance')
    expect(palette.colorBase.toLowerCase()).toBe('#1b3a6b')
  })

  it('GENRE_PALETTES 15 genre içerir', () => {
    expect(Object.keys(GENRE_PALETTES)).toHaveLength(15)
  })
})
