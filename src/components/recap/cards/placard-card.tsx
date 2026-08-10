'use client'

import Image from 'next/image'
import Link from 'next/link'
import { motion, useReducedMotion } from 'motion/react'
import { recapCoverArtSrc, type RecapCoverArtId } from '@/lib/recap/cover-art'
import styles from './placard-card.module.css'

export interface PlacardData {
  volumeLabel: string
  minutes: number
  tracks: number
  artists: number
  coverArtId: RecapCoverArtId
}

const nf = new Intl.NumberFormat('tr-TR')

export function PlacardCard({ data }: { data: PlacardData }) {
  const reduced = useReducedMotion()
  const src = recapCoverArtSrc(data.coverArtId)

  return (
    <div className={styles.frame}>
      <div className={styles.scrim} aria-hidden />

      <motion.div
        className={styles.layout}
        initial={reduced ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={
          reduced ? { duration: 0 } : { type: 'spring', stiffness: 120, damping: 20 }
        }
      >
        <figure className={styles.artStage}>
          <Image
            src={src}
            alt="Dönem kapak sanatı"
            fill
            className={styles.art}
            sizes="(min-width: 768px) 280px, 52vw"
            style={{ objectFit: 'contain' }}
          />
        </figure>

        <div className={styles.copy}>
          <span className={styles.eyebrow}>ROSSO ANNUAL ARCHIVE · {data.volumeLabel}</span>
          <p className={styles.minutes}>
            {nf.format(data.minutes)}
            <span className={styles.minutesUnit}>dakika</span>
          </p>
          <div className={styles.meta}>
            <span className={styles.metaItem}>
              {nf.format(data.tracks)}
              <span className={styles.metaLabel}>şarkı</span>
            </span>
            <span className={styles.metaDot} aria-hidden>
              ·
            </span>
            <span className={styles.metaItem}>
              {nf.format(data.artists)}
              <span className={styles.metaLabel}>sanatçı</span>
            </span>
          </div>
        </div>
      </motion.div>

      <Link href="/recap" className={styles.exportTag}>
        ARŞİVE DÖN
      </Link>
    </div>
  )
}
