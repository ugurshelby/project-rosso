'use client'

import { motion, useReducedMotion } from 'motion/react'
import { Disc3 } from 'lucide-react'
import { RecapImage } from './recap-image'
import styles from './obsession-card.module.css'

export interface ObsessionData {
  title: string
  artist: string
  plays: number
  hours: number
  sharePct: number
  spanDays: number
  peakWindowPlays: number
  peakWindowStart: string | null
  imageUrl?: string | null
}

const nf = new Intl.NumberFormat('tr-TR')

function monthLabel(iso: string | null): string | null {
  if (!iso) return null
  const [y, m] = iso.split('-').map(Number)
  if (!y || !m) return null
  return new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(Date.UTC(y, m - 1, 1)))
    .toLocaleUpperCase('tr-TR')
}

export function ObsessionCard({ data }: { data: ObsessionData }) {
  const reduced = useReducedMotion()
  const donem = monthLabel(data.peakWindowStart)

  const spring = reduced
    ? { duration: 0 }
    : ({ type: 'spring', stiffness: 380, damping: 34 } as const)

  return (
    <div className={styles.frame}>
      <div className={styles.glow} aria-hidden />
      {data.imageUrl ? (
        <div
          className={styles.ambient}
          style={{ backgroundImage: `url(${data.imageUrl})` }}
          aria-hidden
        />
      ) : null}

      <div className={styles.content}>
        <motion.div
          className={styles.hero}
          initial={reduced ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={spring}
        >
          <span className={styles.eyebrow}>saplandığın şarkı</span>

          <div className={styles.coverWrap}>
            <RecapImage
              src={data.imageUrl}
              alt={`${data.title} kapağı`}
              className={styles.cover}
              fallback={
                <span className={styles.coverFallback}>
                  <Disc3 size={40} strokeWidth={1.25} aria-hidden />
                </span>
              }
            />
          </div>

          <div className={styles.identity}>
            <h2 className={styles.title}>{data.title}</h2>
            <p className={styles.artist}>{data.artist}</p>
          </div>
        </motion.div>

        <motion.div
          className={styles.statsBand}
          initial={reduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduced ? { duration: 0 } : { ...spring, delay: 0.08 }}
        >
          <div className={styles.statCell}>
            <span className={styles.statValue}>{nf.format(data.peakWindowPlays)}</span>
            <span className={styles.statLabel}>kez · 30 günde</span>
          </div>
          <div className={styles.statCell}>
            <span className={styles.statValue}>{nf.format(data.plays)}</span>
            <span className={styles.statLabel}>toplam çalma</span>
          </div>
          <div className={styles.statCell}>
            <span className={styles.statValue}>{data.hours.toFixed(1)}</span>
            <span className={styles.statLabel}>saat</span>
          </div>
          {donem ? (
            <div className={styles.statCell}>
              <span className={styles.statValueSm}>{donem}</span>
              <span className={styles.statLabel}>zirve ay</span>
            </div>
          ) : null}
        </motion.div>
      </div>
    </div>
  )
}
