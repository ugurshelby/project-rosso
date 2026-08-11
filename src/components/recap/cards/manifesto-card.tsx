'use client'

import { animate, motion, useReducedMotion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { RecapStatGrid, type RecapStatCellData } from '../recap-stat-grid'
import styles from './manifesto-card.module.css'

/**
 * Kart 2 — Sinematik manifesto poster.
 * Hero dakika + 6 istatistik hücresi; açıklama cümlesi yok.
 */
export interface ManifestoData {
  minutes: number
  tracks: number
  artists: number
  dominant_genre: string | null
  car_hours?: number
  car_sessions?: number
  genre_count?: number
  new_artists?: number
  /**
   * A13.8 — dinleme yaşı. Alan **yoksa satır basılmaz** (doğum tarihi yok ya
   * da release_year kapsaması yetersiz). Uydurma yaş göstermek yasak.
   */
  listening_age?: number
}

const nf = new Intl.NumberFormat('tr-TR')

function AnimatedMinutes({ value, reduced }: { value: number; reduced: boolean }) {
  if (reduced) {
    return (
      <span className={styles.heroValue} style={{ fontVariantNumeric: 'tabular-nums' }}>
        {nf.format(value)}
      </span>
    )
  }
  return <AnimatedMinutesCounter value={value} />
}

function AnimatedMinutesCounter({ value }: { value: number }) {
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    const controls = animate(0, value, {
      type: 'spring',
      stiffness: 380,
      damping: 34,
      onUpdate: (v) => setDisplay(Math.round(v)),
    })
    return () => controls.stop()
  }, [value])

  return (
    <span className={styles.heroValue} style={{ fontVariantNumeric: 'tabular-nums' }}>
      {nf.format(display)}
    </span>
  )
}

function buildStatCells(data: ManifestoData): RecapStatCellData[] {
  const cells: RecapStatCellData[] = [
    { value: nf.format(data.tracks), label: 'şarkı' },
    { value: nf.format(data.artists), label: 'sanatçı' },
  ]

  if (data.dominant_genre) {
    cells.push({
      value: data.dominant_genre.toLocaleLowerCase('tr-TR'),
      label: 'baskın tür',
      variant: 'genre',
    })
  }

  if (data.genre_count) {
    cells.push({ value: nf.format(data.genre_count), label: 'farklı tür' })
  }

  if (data.new_artists) {
    cells.push({ value: nf.format(data.new_artists), label: 'yeni sanatçı' })
  }

  if (data.listening_age) {
    cells.push({ value: nf.format(data.listening_age), label: 'müzik yaşın' })
  }

  return cells
}

export function ManifestoCard({
  data,
  periodLabel,
}: {
  data: ManifestoData
  periodLabel?: string
}) {
  const reduced = useReducedMotion() ?? false
  const eyebrow = periodLabel?.toLocaleUpperCase('tr-TR')
  const statCells = useMemo(() => buildStatCells(data), [data])

  return (
    <div className={styles.frame}>
      <div className={styles.atmosphere} aria-hidden />
      <div className={styles.beam} aria-hidden />
      <div className={styles.grain} aria-hidden />

      <div className={styles.content}>
        <div className={styles.poster}>
          {eyebrow ? (
            <motion.div
              className={styles.eyebrowRow}
              initial={reduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reduced ? { duration: 0 } : { duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              <span className={styles.eyebrowRule} />
              <p className={styles.eyebrow}>{eyebrow}</p>
              <span className={styles.eyebrowRule} />
            </motion.div>
          ) : null}

          <div className={styles.heroStack}>
            <div className={styles.heroHalo} aria-hidden />
            <div className={styles.hero}>
              <AnimatedMinutes value={data.minutes} reduced={reduced} />
              <span className={styles.heroUnit}>dakika</span>
            </div>
            <div className={styles.heroHorizon} aria-hidden />
          </div>

          <motion.div
            initial={reduced ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              reduced
                ? { duration: 0 }
                : { duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }
            }
          >
            <RecapStatGrid cells={statCells} />
          </motion.div>
        </div>
      </div>
    </div>
  )
}
