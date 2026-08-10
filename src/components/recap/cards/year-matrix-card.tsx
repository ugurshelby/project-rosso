'use client'

import { motion, useReducedMotion } from 'motion/react'
import { RecapStatGrid, type RecapStatCellData } from '../recap-stat-grid'
import styles from './year-matrix-card.module.css'

export interface YearMatrixData {
  minutes: number | null
  newArtists: number | null
  streakDays: number | null
  peakDayLabel: string | null
}

const nf = new Intl.NumberFormat('tr-TR')

function fmt(v: number | null): string {
  return v === null ? '—' : nf.format(v)
}

function buildStatCells(data: YearMatrixData): RecapStatCellData[] {
  const cells: RecapStatCellData[] = []

  if (data.newArtists !== null) {
    cells.push({ value: fmt(data.newArtists), label: 'yeni sanatçı' })
  }

  if (data.streakDays !== null) {
    cells.push({ value: fmt(data.streakDays), label: 'gün seri' })
  }

  if (data.peakDayLabel) {
    cells.push({ value: data.peakDayLabel, label: 'zirve gün' })
  }

  return cells
}

export function YearMatrixCard({
  data,
  periodLabel,
}: {
  data: YearMatrixData
  periodLabel?: string
}) {
  const reduced = useReducedMotion() ?? false
  const eyebrow = periodLabel?.toLocaleUpperCase('tr-TR') ?? 'YIL ÖZETİ'
  const statCells = buildStatCells(data)

  return (
    <div className={styles.frame}>
      <div className={styles.atmosphere} aria-hidden />
      <div className={styles.beam} aria-hidden />
      <div className={styles.grain} aria-hidden />

      <div className={styles.content}>
        <div className={styles.poster}>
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

          <div className={styles.heroStack}>
            <div className={styles.heroHalo} aria-hidden />
            <div className={styles.hero}>
              <span className={styles.heroValue}>{fmt(data.minutes)}</span>
              <span className={styles.heroUnit}>dakika</span>
            </div>
            <div className={styles.heroHorizon} aria-hidden />
          </div>

          {statCells.length > 0 ? (
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={
                reduced
                  ? { duration: 0 }
                  : { duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }
              }
            >
              <RecapStatGrid cells={statCells} animate={false} />
            </motion.div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
