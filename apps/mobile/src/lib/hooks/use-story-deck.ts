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
  /** Basılı tutulurken otomatik ilerleme durur (K4). */
  paused: boolean
  setPaused: (v: boolean) => void
}

export function useStoryDeck({
  total,
  autoAdvanceMs = 0,
  onExitForward,
}: UseStoryDeckOptions): StoryDeckApi {
  const [index, setIndex] = useState(0)
  /*
   * 🔴 K4 (2026-08-14) — BASILI TUTUNCA DURAKLA.
   *
   * Instagram Stories'in en köklü alışkanlığı: bir kartı okumak isteyen
   * kullanıcı parmağını basılı tutar ve sayaç durur. Bizde yoktu — kart
   * 6,5 saniyede kayıyordu ve uzun metinli kartlar (manifesto, plaket)
   * okunamadan geçiyordu. §1 Jakob's Law'ın doğrudan ihlaliydi.
   */
  const [paused, setPaused] = useState(false)
  const reduced = usePrefersReducedMotion()

  /*
   * Deste uzunluğu değişince başa dön.
   *
   * ⚠ `useEffect` ile DEĞİL: effect içinde `setState` zincirleme render
   * tetikler (`react-hooks/set-state-in-effect`) ve bir kare boyunca
   * ESKİ index'le render edilir — deste kısaldıysa o kare aralık dışı
   * bir karta bakar. Render sırasında türetmek React'in bu durum için
   * önerdiği kalıptır ve fazladan kare üretmez.
   *
   * Aynı gerekçe bu dosyada `go()` içinde de uygulanmış (duraklama
   * sıfırlaması) — desen tutarlı tutuldu.
   */
  const [oncekiTotal, setOncekiTotal] = useState(total)
  if (oncekiTotal !== total) {
    setOncekiTotal(total)
    setIndex(0)
  }

  const go = useCallback(
    (next: number) => {
      if (total <= 0) return
      if (next >= total) {
        onExitForward?.()
        return
      }
      /*
       * ⚠ Duraklama burada sıfırlanır, `useEffect([index])` ile DEĞİL.
       *   Effect içinde `setState` çağırmak zincirleme render tetikler
       *   (`react-hooks/set-state-in-effect`) ve fazladan bir kare
       *   gecikme yaratır. Kart değişimi bir OLAYdır — sıfırlama da
       *   olayın içinde yapılır.
       *
       *   Neden gerekli: parmak kaldırılmadan kaydırılırsa `onPressOut`
       *   gelmeyebilir ve deck kalıcı olarak duraklamış kalırdı.
       */
      setPaused(false)
      setIndex(Math.min(Math.max(next, 0), total - 1))
    },
    [total, onExitForward],
  )

  const next = useCallback(() => go(index + 1), [go, index])
  const prev = useCallback(() => go(index - 1), [go, index])

  const autoPlaying = canStoryAutoAdvance(reduced, autoAdvanceMs, index, total, paused)

  useEffect(() => {
    if (!autoPlaying) return
    const id = setTimeout(() => go(index + 1), autoAdvanceMs)
    return () => clearTimeout(id)
  }, [autoPlaying, autoAdvanceMs, index, go])

  return { index, go, next, prev, reduced, autoPlaying, paused, setPaused }
}
