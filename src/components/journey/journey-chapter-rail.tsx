'use client'

import { Fragment } from 'react'
import type { JourneyYear } from '@/lib/journey/read'
import styles from './journey-chapter-rail.module.css'

interface JourneyChapterRailProps {
  years: JourneyYear[]
  activeYear: number
  onYearSelect: (year: number) => void
}

/**
 * Yıl bölüm şeridi — hero sonrası sticky, ortalanmış chapter kapsülü.
 */
export function JourneyChapterRail({ years, activeYear, onYearSelect }: JourneyChapterRailProps) {
  return (
    <nav className={styles.rail} aria-label="Yıllar">
      <div className={styles.railCenter}>
        <div className={styles.railCapsule}>
          <div className={styles.railTrack}>
            {years.map((y, i) => {
              const isActive = y.year === activeYear
              const isBreak = y.isBreakpoint
              return (
                <Fragment key={y.year}>
                  <button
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
