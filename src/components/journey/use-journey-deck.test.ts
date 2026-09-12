import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useJourneyDeck } from './use-journey-deck'
import type { JourneyYear } from '@/lib/journey/types'

// Mock journeyAudio
vi.mock('@/lib/journey/journey-audio', () => ({
  journeyAudio: {
    pulseBoundary: vi.fn(),
  },
}))

const mockYears: JourneyYear[] = [
  {
    year: 2021,
    playCount: 10000,
    totalMinutes: 30000,
    trackCount: 1500,
    artistCount: 500,
    newArtistCount: 300,
    discoveryRate: 0.6,
    loyalty: 4.5,
    genreLabel: 'Indie Pop',
    genreVariety: 20,
    dominantShare: 0.3,
    genreBreakdown: [],
    isBreakpoint: false,
    topTrack: { title: 'Song 1', artist: 'Artist 1', plays: 100 },
  },
  {
    year: 2022,
    playCount: 15000,
    totalMinutes: 45000,
    trackCount: 2000,
    artistCount: 600,
    newArtistCount: 400,
    discoveryRate: 0.7,
    loyalty: 4.2,
    genreLabel: 'Synthwave',
    genreVariety: 25,
    dominantShare: 0.35,
    genreBreakdown: [],
    isBreakpoint: true,
    topTrack: { title: 'Song 2', artist: 'Artist 2', plays: 120 },
  },
]

describe('useJourneyDeck', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('builds the chapters list correctly with origin, years, and today', () => {
    const { result } = renderHook(() => useJourneyDeck({ years: mockYears }))

    expect(result.current.chapters).toHaveLength(4)
    expect(result.current.chapters[0]).toEqual({ id: 'origin', type: 'origin', title: 'Origin' })
    expect(result.current.chapters[1]).toMatchObject({ id: 2021, type: 'year', year: 2021, isBreakpoint: false })
    expect(result.current.chapters[2]).toMatchObject({ id: 2022, type: 'year', year: 2022, isBreakpoint: true })
    expect(result.current.chapters[3]).toEqual({ id: 'today', type: 'today', title: 'Today' })
  })

  it('starts at origin by default and navigates forward and backward', () => {
    const { result } = renderHook(() => useJourneyDeck({ years: mockYears }))

    expect(result.current.currentIndex).toBe(0)
    expect(result.current.activeChapter.id).toBe('origin')
    expect(result.current.hasPrev).toBe(false)
    expect(result.current.hasNext).toBe(true)

    // Move to next chapter
    act(() => {
      result.current.next()
    })

    expect(result.current.currentIndex).toBe(1)
    expect(result.current.activeChapter.id).toBe(2021)
    expect(result.current.direction).toBe(1)
    expect(result.current.hasPrev).toBe(true)

    // Move to previous chapter
    act(() => {
      result.current.prev()
    })

    expect(result.current.currentIndex).toBe(0)
    expect(result.current.activeChapter.id).toBe('origin')
    expect(result.current.direction).toBe(-1)
  })

  it('clamps boundaries and jumps to specific chapters via goToChapter', () => {
    const { result } = renderHook(() => useJourneyDeck({ years: mockYears }))

    // Clamps below 0
    act(() => {
      result.current.prev()
    })
    expect(result.current.currentIndex).toBe(0)

    // Jump to today
    act(() => {
      result.current.goToChapter('today')
    })
    expect(result.current.currentIndex).toBe(3)
    expect(result.current.hasNext).toBe(false)

    // Clamps beyond length
    act(() => {
      result.current.next()
    })
    expect(result.current.currentIndex).toBe(3)

    // Jump to 2022
    act(() => {
      result.current.goToChapter(2022)
    })
    expect(result.current.currentIndex).toBe(2)
    expect(result.current.activeChapter.id).toBe(2022)
  })

  it('responds to keyboard arrow navigation', () => {
    const { result } = renderHook(() => useJourneyDeck({ years: mockYears }))

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))
    })
    expect(result.current.currentIndex).toBe(1)

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }))
    })
    expect(result.current.currentIndex).toBe(0)

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'End' }))
    })
    expect(result.current.currentIndex).toBe(3)

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home' }))
    })
    expect(result.current.currentIndex).toBe(0)
  })
})
