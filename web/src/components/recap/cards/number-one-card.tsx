'use client'

import { motion, useReducedMotion } from 'motion/react'
import { Music, User } from 'lucide-react'
import { cleanTrackTitle } from '@/lib/recap/clean-title'
import { RecapImage } from './recap-image'
import styles from './number-one-card.module.css'

export interface NumberOneData {
  artistName: string | null
  artistHours: number | null
  artistImageUrl?: string | null
  trackTitle: string | null
  trackArtist: string | null
  trackHours: number | null
  trackImageUrl?: string | null
}

const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1, minimumFractionDigits: 1 })
const EASE_OUT = [0.23, 1, 0.32, 1] as const

/**
 * Kart 9 — TIME WITH YOUR #1 (Baştan yeniden tasarım).
 * Eşit görsel ağırlık, birebir eşleşen 1:1 kapak/portre ölçeği,
 * simetrik koyu cam vitrin kartları ve net tipografik hiyerarşi.
 */
export function NumberOneCard({ data }: { data: NumberOneData }) {
  const reduced = useReducedMotion()
  const showArtist =
    Boolean(data.artistName) && data.artistHours !== null && data.artistHours > 0
  const showTrack =
    Boolean(data.trackTitle) && data.trackHours !== null && data.trackHours > 0
  const trackTitle = data.trackTitle ? cleanTrackTitle(data.trackTitle) : data.trackTitle
  const both = showArtist && showTrack

  return (
    <div className={styles.frame}>
      <div className={styles.glow} aria-hidden />

      <div className={styles.content}>
        <motion.header
          className={styles.header}
          initial={reduced ? false : { opacity: 0, transform: 'translateY(10px)' }}
          animate={{ opacity: 1, transform: 'translateY(0px)' }}
          transition={reduced ? { duration: 0 } : { duration: 0.26, ease: EASE_OUT }}
        >
          <span className={styles.eyebrow}>TIME WITH YOUR #1</span>
          <h2 className={styles.headline}>MOST DEVOTED HOURS</h2>
        </motion.header>

        <div className={`${styles.grid} ${!both ? styles.gridSingle : ''}`}>
          {showArtist ? (
            <motion.article
              className={styles.pedestal}
              initial={reduced ? false : { opacity: 0, transform: 'translateY(16px) scale(0.97)' }}
              animate={{ opacity: 1, transform: 'translateY(0px) scale(1)' }}
              transition={reduced ? { duration: 0 } : { duration: 0.3, delay: 0.05, ease: EASE_OUT }}
            >
              <span className={styles.roleBadge}>#1 ARTIST</span>

              <div className={`${styles.artworkFrame} ${styles.artworkCircle}`}>
                <RecapImage
                  size={256}
                  src={data.artistImageUrl}
                  className={styles.artworkImg}
                  alt={data.artistName ?? ''}
                  fallback={
                    <span className={styles.artworkFallback}>
                      <User size={34} strokeWidth={1.4} aria-hidden />
                    </span>
                  }
                />
              </div>

              <div className={styles.metricBlock}>
                <p className={styles.hours}>{nf.format(data.artistHours!)}</p>
                <span className={styles.unit}>HOURS</span>
              </div>

              <div className={styles.identity}>
                <p className={styles.name}>{data.artistName}</p>
              </div>
            </motion.article>
          ) : null}

          {showTrack ? (
            <motion.article
              className={styles.pedestal}
              initial={reduced ? false : { opacity: 0, transform: 'translateY(16px) scale(0.97)' }}
              animate={{ opacity: 1, transform: 'translateY(0px) scale(1)' }}
              transition={
                reduced
                  ? { duration: 0 }
                  : { duration: 0.3, delay: both ? 0.11 : 0.05, ease: EASE_OUT }
              }
            >
              <span className={styles.roleBadge}>#1 TRACK</span>

              <div className={`${styles.artworkFrame} ${styles.artworkSquare}`}>
                <RecapImage
                  size={256}
                  src={data.trackImageUrl}
                  className={styles.artworkImg}
                  alt={trackTitle ?? ''}
                  fallback={
                    <span className={styles.artworkFallback}>
                      <Music size={34} strokeWidth={1.4} aria-hidden />
                    </span>
                  }
                />
              </div>

              <div className={styles.metricBlock}>
                <p className={styles.hours}>{nf.format(data.trackHours!)}</p>
                <span className={styles.unit}>HOURS</span>
              </div>

              <div className={styles.identity}>
                <p className={styles.name}>{trackTitle}</p>
                {data.trackArtist ? (
                  <p className={styles.subname}>{data.trackArtist}</p>
                ) : null}
              </div>
            </motion.article>
          ) : null}
        </div>
      </div>
    </div>
  )
}
