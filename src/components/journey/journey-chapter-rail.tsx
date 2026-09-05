'use client'

import { Fragment, useEffect, useRef } from 'react'
import type { JourneyYear } from '@/lib/journey/types'
import styles from './journey-chapter-rail.module.css'

interface JourneyChapterRailProps {
  years: JourneyYear[]
  activeYear: number
  onYearSelect: (year: number) => void
}

/**
 * Yıl bölüm şeridi — hero sonrası sticky, ortalanmış chapter kapsülü.
 * Mobil ekranda otomatik aktif yılı ortalar.
 */
export function JourneyChapterRail({ years, activeYear, onYearSelect }: JourneyChapterRailProps) {
  const btnRefs = useRef<Map<number, HTMLButtonElement>>(new Map())

  useEffect(() => {
    const btn = btnRefs.current.get(activeYear)
    if (btn) {
      btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
    }
  }, [activeYear])

  return (
    <nav className={styles.rail} aria-label="Years">
      <div className={styles.railCenter}>
        <div className={styles.railCapsule}>
          <div className={styles.railTrack}>
            {years.map((y, i) => {
              const isActive = y.year === activeYear
              const isBreak = y.isBreakpoint
              return (
                <Fragment key={y.year}>
                  <button
                    ref={(el) => {
                      if (el) btnRefs.current.set(y.year, el)
                      else btnRefs.current.delete(y.year)
                    }}
                    type="button"
                    className={`${styles.chapter} ${isActive ? styles.chapterOn : ''} ${isBreak ? styles.chapterBreak : ''}`}
                    onClick={() => onYearSelect(y.year)}
                    aria-label={`${y.year} yılına git`}
                    aria-current={isActive ? 'true' : undefined}
                  >
                    <span className={styles.chapterYear}>{y.year}</span>
                    {isBreak ? <span className={styles.chapterMark} aria-hidden>🔥</span> : null}
                  </button>
                  {i < years.length - 1 ? <span className={styles.chapterSpine} aria-hidden /> : null}
                </Fragment>
              )
            })}
          </div>
        </div>
      </div>
    </nav>
  )
}
