import { describe, expect, it } from 'vitest'
import {
  canvasBackground,
  layerMotion,
  sceneMountWindow,
  scenePresence,
  smoothScenePresence,
  timelineIndex,
} from './scrolly-timeline'

describe('scrolly-timeline', () => {
  it('scenePresence crossfades linearly at midpoint', () => {
    expect(scenePresence(0, 0, 4)).toBe(1)
    expect(scenePresence(0.125, 0, 4)).toBeCloseTo(0.5)
    expect(scenePresence(0.125, 1, 4)).toBeCloseTo(0.5)
    expect(scenePresence(0.5, 2, 4)).toBe(1)
  })

  it('layerMotion x stays bounded (no quadratic drift)', () => {
    const mid = layerMotion(0.25, 1, 4, 22)
    expect(Math.abs(mid.x)).toBeLessThan(80)
  })

  it('canvasBackground interpolates between stops', () => {
    expect(canvasBackground(0, ['#000000', '#ffffff'])).toBe('rgb(0 0 0)')
    expect(canvasBackground(1, ['#000000', '#ffffff'])).toBe('rgb(255 255 255)')
  })

  it('timelineIndex maps full scroll to step count', () => {
    expect(timelineIndex(1, 4)).toBe(4)
    expect(timelineIndex(0.5, 4)).toBe(2)
  })

  it('smoothScenePresence eases at edges', () => {
    expect(smoothScenePresence(0, 0, 4)).toBe(1)
    expect(smoothScenePresence(0.5, 2, 4)).toBe(1)
    expect(smoothScenePresence(0.2, 0, 4)).toBeLessThan(scenePresence(0.2, 0, 4))
  })

  it('sceneMountWindow keeps neighbors mounted', () => {
    expect(sceneMountWindow(0.5, 3, 7)).toBe(true)
    expect(sceneMountWindow(0.5, 0, 7)).toBe(false)
    expect(sceneMountWindow(0.1, 1, 7)).toBe(true)
  })
})
