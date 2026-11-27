'use client'

import Image from 'next/image'
import Link from 'next/link'
import { motion, useReducedMotion } from 'motion/react'
import { recapCoverArtSrc, type RecapCoverArtId } from '@/lib/recap/cover-art'
import { useT } from '@/lib/i18n/provider'
import styles from './placard-card.module.css'

export interface PlacardData {
  volumeLabel: string
  issueLabel: string
  minutes: number
  tracks: number
  artists: number
  coverArtId: RecapCoverArtId
}

const nf = new Intl.NumberFormat('en-US')
const EASE_OUT = [0.23, 1, 0.32, 1] as const

export function PlacardCard({ data }: { data: PlacardData }) {
  const reduced = useReducedMotion()
  const { t } = useT()
  const src = recapCoverArtSrc(data.coverArtId)

  return (
    <div className={styles.frame}>
      <div
        className={styles.ambient}
        style={{ backgroundImage: `url(${src})` }}
        aria-hidden
      />
      <div className={styles.scrim} aria-hidden />

      <motion.div
        className={styles.layout}
        initial={reduced ? false : { opacity: 0, transform: 'translateY(14px)' }}
        animate={{ opacity: 1, transform: 'translateY(0px)' }}
        transition={reduced ? { duration: 0 } : { duration: 0.3, ease: EASE_OUT }}
      >
        <figure className={styles.artStage}>
          <Image
            src={src}
            alt={t('recap.placard.coverAlt')}
            fill
            className={styles.art}
            sizes="(min-width: 768px) 240px, 52vw"
            style={{ objectFit: 'contain' }}
          />
        </figure>

        <div className={styles.finale}>
          <span className={styles.eyebrow}>ROSSO {data.issueLabel} · {data.volumeLabel}</span>
          <h2 className={styles.theEnd}>ON THE RECORD</h2>
        </div>

        <div className={styles.meta}>
          <span className={styles.metaItem}>
            {nf.format(data.minutes)}
            <span className={styles.metaLabel}>minutes</span>
          </span>
          <span className={styles.metaDot} aria-hidden>
            ·
          </span>
          <span className={styles.metaItem}>
            {nf.format(data.tracks)}
            <span className={styles.metaLabel}>tracks</span>
          </span>
          <span className={styles.metaDot} aria-hidden>
            ·
          </span>
          <span className={styles.metaItem}>
            {nf.format(data.artists)}
            <span className={styles.metaLabel}>artists</span>
          </span>
        </div>

        <Link href="/recap" className={styles.exportTag}>
          {t('recap.placard.backToArchive')}
        </Link>
      </motion.div>
    </div>
  )
}
