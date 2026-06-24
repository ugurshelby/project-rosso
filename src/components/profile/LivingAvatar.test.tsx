import { describe, it, expect, vi } from 'vitest'
import { resolveGenrePalette, PALETTES, GENRE_PALETTES } from './LivingAvatar'

// Three.js + R3F ortam bağımlılığı: sadece pure logic test edilir
vi.mock('@react-three/fiber', () => ({ Canvas: () => null, useFrame: () => {} }))
vi.mock('three', () => {
  const Color = vi.fn().mockImplementation(() => ({ r: 0, g: 0, b: 0 }))
  const Vector3 = vi.fn().mockImplementation(() => ({}))
  return { Color, Vector3, ShaderMaterial: vi.fn() }
})

describe('resolveGenrePalette', () => {
  it('null genre → Deep Ocean / Coastal Sand fallback (navy blue tones)', () => {
    const palette = resolveGenrePalette(null)
    // Deep Ocean: navy blue (#1B3A6B) primary
    expect(palette.colorA.toLowerCase()).toBe('#1b3a6b')
  })

  it('undefined genre → Deep Ocean fallback', () => {
    const palette = resolveGenrePalette(undefined)
    expect(palette.colorA.toLowerCase()).toBe('#1b3a6b')
  })

  it('bilinen genre → doğru paleti döndürür', () => {
    const palette = resolveGenrePalette('Jazz')
    expect(palette.colorA).toBe(GENRE_PALETTES['Jazz'].colorA)
  })

  it('büyük/küçük harf farklılığı → yine bulur', () => {
    const palette = resolveGenrePalette('electronic')
    expect(palette.colorA).toBe(GENRE_PALETTES['Electronic'].colorA)
  })

  it('bilinmeyen genre → Deep Ocean fallback', () => {
    const palette = resolveGenrePalette('Quantum Trance')
    expect(palette.colorA.toLowerCase()).toBe('#1b3a6b')
  })

  it('PALETTES 4 mood içerir', () => {
    expect(Object.keys(PALETTES)).toHaveLength(4)
  })

  it('GENRE_PALETTES 15 genre içerir', () => {
    expect(Object.keys(GENRE_PALETTES)).toHaveLength(15)
  })
})
