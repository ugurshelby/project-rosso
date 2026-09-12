'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { JourneyYear } from '@/lib/journey/types'
import { journeyAudio } from '@/lib/journey/journey-audio'

export type ChapterId = 'origin' | number | 'today'

export interface JourneyChapter {
  id: ChapterId
  type: 'origin' | 'year' | 'today'
  title: string
  year?: number
  isBreakpoint?: boolean
}

export interface UseJourneyDeckOptions {
  years: JourneyYear[]
  initialChapterId?: ChapterId
  onChapterChange?: (chapter: JourneyChapter) => void
}

export interface JourneyDeckApi {
  chapters: JourneyChapter[]
  currentIndex: number
  activeChapter: JourneyChapter
  direction: 1 | -1
  go: (nextIndex: number) => void
  goToChapter: (id: ChapterId) => void
  next: () => void
  prev: () => void
  hasNext: boolean
  hasPrev: boolean
  touchHandlers: {
    onTouchStart: (e: React.TouchEvent) => void
    onTouchEnd: (e: React.TouchEvent) => void
  }
}

/** Minimum horizontal distance (px) required to trigger a swipe */
const SWIPE_THRESHOLD = 48
/** Maximum vertical ratio before treating the gesture as vertical scroll */
const HORIZONTAL_BIAS_RATIO = 1.3

export function useJourneyDeck({
  years,
  initialChapterId,
  onChapterChange,
}: UseJourneyDeckOptions): JourneyDeckApi {
  const chapters: JourneyChapter[] = useMemo(() => {
    const list: JourneyChapter[] = [
      { id: 'origin', type: 'origin', title: 'Origin' },
    ]

    for (const y of years) {
      list.push({
        id: y.year,
        type: 'year',
        year: y.year,
        isBreakpoint: !!y.isBreakpoint,
        title: String(y.year),
      })
    }

    list.push({ id: 'today', type: 'today', title: 'Today' })
    return list
  }, [years])

  const initialIndex = useMemo(() => {
    if (!initialChapterId) return 0
    const idx = chapters.findIndex((c) => c.id === initialChapterId)
    return idx >= 0 ? idx : 0
  }, [chapters, initialChapterId])

  const [currentIndex, setCurrentIndex] = useState<number>(initialIndex)
  const [direction, setDirection] = useState<1 | -1>(1)
  const prevIndexRef = useRef<number>(initialIndex)

  const activeChapter = chapters[currentIndex] ?? chapters[0]!

  const go = useCallback(
    (nextIdx: number) => {
      const clamped = Math.min(Math.max(nextIdx, 0), chapters.length - 1)
      if (clamped === prevIndexRef.current) return

      const nextDir: 1 | -1 = clamped > prevIndexRef.current ? 1 : -1
      setDirection(nextDir)
      prevIndexRef.current = clamped
      setCurrentIndex(clamped)

      // Chapter boundary tactile pulse + audio harmonic swell
      journeyAudio.pulseBoundary(1.0)

      const targetChapter = chapters[clamped]
      if (targetChapter) {
        onChapterChange?.(targetChapter)
      }
    },
    [chapters, onChapterChange],
  )

  const goToChapter = useCallback(
    (id: ChapterId) => {
      const idx = chapters.findIndex((c) => c.id === id)
      if (idx >= 0) {
        go(idx)
      }
    },
    [chapters, go],
  )

  const next = useCallback(() => {
    go(currentIndex + 1)
  }, [go, currentIndex])

  const prev = useCallback(() => {
    go(currentIndex - 1)
  }, [go, currentIndex])

  const hasNext = currentIndex < chapters.length - 1
  const hasPrev = currentIndex > 0

  // Keyboard navigation: ArrowRight / ArrowDown -> Next, ArrowLeft / ArrowUp -> Prev
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if user is inside an input, textarea or interactive widget
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target as HTMLElement)?.isContentEditable
      ) {
        return
      }

      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault()
        go(prevIndexRef.current + 1)
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault()
        go(prevIndexRef.current - 1)
      } else if (e.key === 'Home') {
        e.preventDefault()
        go(0)
      } else if (e.key === 'End') {
        e.preventDefault()
        go(chapters.length - 1)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [chapters.length, go])

  // Touch Swipe navigation (Horizontal bias aware)
  const touchStart = useRef<{ x: number; y: number } | null>(null)

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    const t = e.touches[0]
    if (t) {
      touchStart.current = { x: t.clientX, y: t.clientY }
    }
  }, [])

  const onTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      const start = touchStart.current
      touchStart.current = null
      if (!start) return

      const t = e.changedTouches[0]
      if (!t) return

      const deltaX = t.clientX - start.x
      const deltaY = t.clientY - start.y

      // Only trigger horizontal swipe if horizontal displacement exceeds threshold
      // AND strongly dominates vertical displacement
      if (
        Math.abs(deltaX) >= SWIPE_THRESHOLD &&
        Math.abs(deltaX) > Math.abs(deltaY) * HORIZONTAL_BIAS_RATIO
      ) {
        if (deltaX < 0) {
          // Swipe Left -> Next chapter
          go(prevIndexRef.current + 1)
        } else {
          // Swipe Right -> Prev chapter
          go(prevIndexRef.current - 1)
        }
      }
    },
    [go],
  )

  return {
    chapters,
    currentIndex,
    activeChapter,
    direction,
    go,
    goToChapter,
    next,
    prev,
    hasNext,
    hasPrev,
    touchHandlers: {
      onTouchStart,
      onTouchEnd,
    },
  }
}
