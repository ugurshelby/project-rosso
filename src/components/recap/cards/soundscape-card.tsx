'use client'

import { motion, useReducedMotion } from 'motion/react'
import {
  SOUNDSCAPE_TICK_HOURS,
  normalizeSoundscapeHourly,
  soundscapeAtmosphereLabel,
  soundscapePeakRange,
  soundscapeTickPosition,
} from '@/lib/recap/soundscape'
import styles from './soundscape-card.module.css'

export interface SoundscapeData {
  hourly: number[]
  peakHour: number
}

export function SoundscapeCard({ data }: { data: SoundscapeData }) {
  const reduced = useReducedMotion()
  const hours = normalizeSoundscapeHourly(data.hourly)
  const max = Math.max(1, ...hours)
  const peak = ((data.peakHour % 24) + 24) % 24
  const { start: rangeStart, end: rangeEnd } = soundscapePeakRange(peak)

  return (
    <div className={styles.frame}>
      <motion.div
        className={styles.head}
        initial={reduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={reduced ? { duration: 0 } : { duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      >
        <span className={styles.eyebrow}>en yoğun saatlerin</span>
        <p className={styles.range}>
          {rangeStart}
          <span className={styles.rangeDash}>—</span>
          {rangeEnd}
        </p>
        <span className={styles.atmosphere}>{soundscapeAtmosphereLabel(peak)}</span>
      </motion.div>

      <div
        className={styles.horizon}
        style={{ '--peak-ratio': (peak + 0.5) / 24 } as React.CSSProperties}
      >
        <div className={styles.horizonLine} aria-hidden />
        <div className={styles.horizonGlow} aria-hidden />

        <motion.div
          className={styles.columns}
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={reduced ? { duration: 0 } : { duration: 0.22 }}
          aria-hidden
        >
          {hours.map((v, h) => {
            const ratio = v / max
            const inPeakBand = h >= peak - 1 && h <= peak + 1
            return (
              <span
                key={h}
                className={[
                  styles.column,
                  h === peak ? styles.columnPeak : '',
                  inPeakBand ? styles.columnBand : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={{ '--h': ratio } as React.CSSProperties}
              />
            )
          })}
        </motion.div>

        <div className={styles.ticks} aria-hidden>
          {SOUNDSCAPE_TICK_HOURS.map((h) => (
            <span
              key={h}
              className={styles.tick}
              style={{ left: `${soundscapeTickPosition(h)}%` }}
            >
              {String(h).padStart(2, '0')}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
