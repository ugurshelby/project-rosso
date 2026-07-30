'use client'

import Link from 'next/link'
import { X } from 'lucide-react'
import type { JourneyYear } from '@/lib/journey/read'
import styles from './journey-chapter-rail.module.css'

interface JourneyChapterRailProps {
  years: JourneyYear[]
  activeYear: number
  onYearSelect: (year: number) => void
}

/**
 * Yıl bölüm şeridi — hero sonrası sticky kalır.
 * Üstteki dağınık timeline + geri link yerine tek, işlevsel navigasyon katmanı.
 */
export function JourneyChapterRail({ years, activeYear, onYearSelect }: JourneyChapterRailProps) {
  return (
    <nav className={styles.rail} aria-label="Yıllar">
      <Link href="/recap" className={styles.railClose} aria-label="Recap arşivine dön">
        <X size={16} strokeWidth={2} aria-hidden />
      </Link>

      <div className={styles.railTrack}>
        {years.map((y, i) => {
          const isActive = y.year === activeYear
          const isBreak = y.isBreakpoint
          return (
            <button
              key={y.year}
              type="button"
              className={`${styles.chapter} ${isActive ? styles.chapterOn : ''} ${isBreak ? styles.chapterBreak : ''}`}
              onClick={() => onYearSelect(y.year)}
              aria-label={`${y.year} yılına git`}
              aria-current={isActive ? 'true' : undefined}
            >
              <span className={styles.chapterYear}>{y.year}</span>
              {isBreak ? <span className={styles.chapterMark} aria-hidden>🔥</span> : null}
              {i < years.length - 1 ? <span className={styles.chapterSpine} aria-hidden /> : null}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
