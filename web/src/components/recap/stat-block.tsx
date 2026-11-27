'use client'

import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import styles from './listening-card.module.css'

interface StatBlockProps {
  totalMs: number
  totalTracks: number
  totalArtists: number
}

function useAnimatedNumber(target: number, reduced: boolean | null): number {
  const [display, setDisplay] = useState(target)
  const currentRef = useRef(target)

  useEffect(() => {
    if (reduced) {
      currentRef.current = target
      return
    }

    const from = currentRef.current
    if (from === target) return

    const duration = 320
    const start = performance.now()
    let rafId = 0

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      const next = Math.round(from + (target - from) * eased)
      currentRef.current = next
      setDisplay(next)
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick)
      }
    }

    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [target, reduced])

  return reduced ? target : display
}

function formatMsParts(ms: number): { value: number; unit: 'hour' | 'hours' | 'min' | 'mins' } {
  const hours = Math.floor(ms / 3600000)
  if (hours === 0) {
    const minutes = Math.floor(ms / 60000)
    return { value: minutes, unit: minutes === 1 ? 'min' : 'mins' }
  }
  return { value: hours, unit: hours === 1 ? 'hour' : 'hours' }
}

export function StatBlock({
  totalMs,
  totalTracks,
  totalArtists,
}: StatBlockProps) {
  const reduced = useReducedMotion()
  const { value: targetTimeValue, unit } = formatMsParts(totalMs)

  const animatedTime = useAnimatedNumber(targetTimeValue, reduced)
  const animatedTracks = useAnimatedNumber(totalTracks, reduced)
  const animatedArtists = useAnimatedNumber(totalArtists, reduced)

  const ariaTimeLabel = `${targetTimeValue.toLocaleString('en-US')} ${unit}`
  const displayTimeLabel = `${animatedTime.toLocaleString('en-US')} ${unit}`

  return (
    <section className={styles.heroBlock} aria-label="Toplam dinleme suresi">
      {/* Yavaşça akan nehir ambiyansı — 49 HOURS çevresinde düşük genlikli GPU akıntı */}
      <div className={styles.heroRiverBackdrop} aria-hidden="true">
        <span className={styles.riverStreamA} />
        <span className={styles.riverStreamB} />
      </div>

      {/* Seviye 3 — Ana süre odak vitrini */}
      <div className={styles.heroMetricFocus}>
        <p
          className={styles.heroDisplay}
          aria-label={`Toplam dinleme suresi: ${ariaTimeLabel}`}
        >
          {displayTimeLabel}
        </p>
        <p className={styles.heroLabel}>Total listening time</p>
      </div>

      {/* Seviye 1 — Yapısal cam destek metrikleri */}
      <div className={styles.heroSecondaryRow} role="list">
        <div className={styles.heroSecondaryStat} role="listitem">
          <span className={styles.heroSecondaryValue}>{animatedTracks.toLocaleString('en-US')}</span>
          <span className={styles.heroSecondaryLabel}>Track</span>
        </div>
        <div className={styles.heroSecondaryStat} role="listitem">
          <span className={styles.heroSecondaryValue}>{animatedArtists.toLocaleString('en-US')}</span>
          <span className={styles.heroSecondaryLabel}>Artist</span>
        </div>
      </div>
    </section>
  )
}
