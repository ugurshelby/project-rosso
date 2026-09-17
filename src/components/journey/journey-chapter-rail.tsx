'use client'

import { Fragment, useEffect, useRef } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import type { JourneyYear } from '@/lib/journey/types'
import styles from './journey-chapter-rail.module.css'

interface JourneyChapterRailProps {
  years: JourneyYear[]
  activeChapterId: string
  onChapterSelect: (id: string) => void
  audioActive?: boolean
  onToggleAudio?: () => void
}

/**
 * Journey Chapter Rail — Floating glass capsule navigation bar.
 * Connects Origin -> Years (with breakpoint indicators) -> Today.
 * Smoothly auto-centers the active chapter on mobile viewports.
 */
export function JourneyChapterRail({
  years,
  activeChapterId,
  onChapterSelect,
  audioActive = false,
  onToggleAudio,
}: JourneyChapterRailProps) {
  const btnRefs = useRef<Map<string, HTMLButtonElement>>(new Map())

  useEffect(() => {
    const key = activeChapterId === 'hero' ? 'origin' : activeChapterId
    const btn = btnRefs.current.get(key)
    if (btn) {
      btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
    }
  }, [activeChapterId])

  const isOriginActive = activeChapterId === 'origin' || activeChapterId === 'hero'
  const isTodayActive = activeChapterId === 'today'

  return (
    <nav className={styles.rail} aria-label="Journey chapters navigation">
      <div className={styles.railCenter}>
        <div className={styles.railCapsule}>
          <div className={styles.railTrack} role="tablist">
            {/* Origin Chapter */}
            <button
              ref={(el) => {
                if (el) btnRefs.current.set('origin', el)
                else btnRefs.current.delete('origin')
              }}
              type="button"
              role="tab"
              aria-selected={isOriginActive}
              className={`${styles.chapter} ${isOriginActive ? styles.chapterOn : ''}`}
              onClick={() => onChapterSelect(activeChapterId === 'origin' ? 'hero' : 'origin')}
              aria-label="Go to Origin: The Beginning"
            >
              <span className={styles.chapterSpecialIcon} aria-hidden>✧</span>
              <span className={styles.chapterYear}>Origin</span>
            </button>

            <span className={styles.chapterSpine} aria-hidden />

            {/* Annual Chapters */}
            {years.map((y, i) => {
              const id = `year-${y.year}`
              const isActive = activeChapterId === id
              const isBreak = y.isBreakpoint

              return (
                <Fragment key={y.year}>
                  <button
                    ref={(el) => {
                      if (el) btnRefs.current.set(id, el)
                      else btnRefs.current.delete(id)
                    }}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`${styles.chapter} ${isActive ? styles.chapterOn : ''} ${isBreak ? styles.chapterBreak : ''}`}
                    onClick={() => onChapterSelect(id)}
                    aria-label={`Go to chapter ${y.year}${isBreak ? ' (Break year)' : ''}`}
                  >
                    <span className={styles.chapterYear}>{y.year}</span>
                    {isBreak ? (
                      <span className={styles.chapterMark} aria-hidden title="Break year">🔥</span>
                    ) : null}
                  </button>
                  {i < years.length - 1 ? (
                    <span className={styles.chapterSpine} aria-hidden />
                  ) : null}
                </Fragment>
              )
            })}

            <span className={styles.chapterSpine} aria-hidden />

            {/* Today Chapter */}
            <button
              ref={(el) => {
                if (el) btnRefs.current.set('today', el)
                else btnRefs.current.delete('today')
              }}
              type="button"
              role="tab"
              aria-selected={isTodayActive}
              className={`${styles.chapter} ${isTodayActive ? styles.chapterOn : ''}`}
              onClick={() => onChapterSelect('today')}
              aria-label="Go to Today and Car Sessions"
            >
              <span className={styles.chapterYear}>Today</span>
              <span className={styles.chapterPulseDot} aria-hidden />
            </button>

            {/* Ambient Acoustic Resonance Toggle (55Hz drone) */}
            {onToggleAudio && (
              <>
                <span className={styles.chapterSpine} aria-hidden />
                <button
                  type="button"
                  className={`${styles.chapter} ${audioActive ? styles.audioBtnOn : styles.audioBtn}`}
                  onClick={onToggleAudio}
                  aria-label={audioActive ? 'Turn off ambient sound' : 'Turn on ambient 55Hz sound'}
                  title={audioActive ? 'Acoustic resonance: on' : 'Acoustic resonance: off'}
                >
                  {audioActive ? (
                    <Volume2 size={13} className={styles.audioIconOn} aria-hidden />
                  ) : (
                    <VolumeX size={13} className={styles.audioIconOff} aria-hidden />
                  )}
                  <span className={styles.audioLabel}>55Hz</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}
