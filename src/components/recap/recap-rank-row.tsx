'use client'

import { motion, useReducedMotion } from 'motion/react'
import { RecapImage } from './cards/recap-image'
import styles from './recap-rank-row.module.css'

const nf = new Intl.NumberFormat('tr-TR')

export interface RecapRankRowProps {
  rank: number
  imageUrl: string | null
  title: string
  subtitle?: string | null
  plays: number
  imageAlt?: string
  animateDelay?: number
  /** Sanatçı satırında yukarı animasyon, şarkıda aşağıdan */
  animateFrom?: 'up' | 'down'
}

export function RecapRankRow({
  rank,
  imageUrl,
  title,
  subtitle,
  plays,
  imageAlt = '',
  animateDelay = 0,
  animateFrom = 'down',
}: RecapRankRowProps) {
  const reduced = useReducedMotion() ?? false
  const y = animateFrom === 'up' ? 12 : -14

  return (
    <motion.div
      className={styles.row}
      initial={reduced ? false : { opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        reduced
          ? { duration: 0 }
          : { type: 'spring', stiffness: 380, damping: 34, delay: animateDelay }
      }
    >
      {imageUrl ? (
        <div className={styles.bg} aria-hidden>
          <RecapImage src={imageUrl} alt="" />
        </div>
      ) : null}
      <div className={styles.glass} aria-hidden />

      <div className={styles.thumb}>
        <RecapImage src={imageUrl} alt={imageAlt} />
      </div>

      <div className={styles.text}>
        <p className={styles.rank}>{String(rank).padStart(2, '0')}</p>
        <h2 className={styles.title}>{title}</h2>
        {subtitle ? <p className={styles.subtitle}>{subtitle}</p> : null}
      </div>

      {/* 🔴 2026-08-11 — "ÇALMA" kelimesi mobilde 67px'in ~40px'ini yiyordu
          ve isimleri bölünmeye zorluyordu (ölçüm: recap-rank-row.module.css
          `.title`). Mobilde yalnız sayı görünür; ≥900px'te kelime döner.
          Ekran okuyucu her iki durumda da tam ifadeyi okur. */}
      <span className={styles.plays}>
        {nf.format(plays)}
        <span className={styles.playsUnit}> ÇALMA</span>
      </span>
    </motion.div>
  )
}
