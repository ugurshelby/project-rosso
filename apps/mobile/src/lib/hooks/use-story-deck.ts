import { useCallback, useEffect, useState } from 'react'
import { usePrefersReducedMotion } from './use-prefers-reduced-motion'
import { canStoryAutoAdvance } from '@/lib/story-deck-policy'

export interface UseStoryDeckOptions {
  total: number
  /** Otomatik ilerleme (ms). 0 → kapalı. */
  autoAdvanceMs?: number
  /** Son karttan ileri — genelde arşive dönüş. */
  onExitForward?: () => void
}

export interface StoryDeckApi {
  index: number
  go: (next: number) => void
  next: () => void
  prev: () => void
  reduced: boolean
  autoPlaying: boolean
}

export function useStoryDeck({
  total,
  autoAdvanceMs = 0,
  onExitForward,
}: UseStoryDeckOptions): StoryDeckApi {
  const [index, setIndex] = useState(0)
  const reduced = usePrefersReducedMotion()

  useEffect(() => {
    setIndex(0)
  }, [total])

  const go = useCallback(
    (next: number) => {
      if (total <= 0) return
      if (next >= total) {
        onExitForward?.()
        return
      }
      setIndex(Math.min(Math.max(next, 0), total - 1))
    },
    [total, onExitForward],
  )

  const next = useCallback(() => go(index + 1), [go, index])
  const prev = useCallback(() => go(index - 1), [go, index])

  const autoPlaying = canStoryAutoAdvance(reduced, autoAdvanceMs, index, total)

  useEffect(() => {
    if (!autoPlaying) return
    const id = setTimeout(() => go(index + 1), autoAdvanceMs)
    return () => clearTimeout(id)
  }, [autoPlaying, autoAdvanceMs, index, go])

  return { index, go, next, prev, reduced, autoPlaying }
}
