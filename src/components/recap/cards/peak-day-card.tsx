'use client'

import { motion, useReducedMotion } from 'motion/react'
import { Music } from 'lucide-react'
import { cleanTrackTitle } from '@/lib/recap/clean-title'
import { RecapImage } from './recap-image'
import './recap-card-atmosphere.css'
import styles from './peak-day-card.module.css'

/**
 * Kart 7 — "The Radar Scan" (FAZ R1.5, 2026-07-21).
 *
 * Efendim'in tarifi ★ KABUL KRİTERİ:
 *   · Kart 3/4'ün görsel şöleninden sonra NEFES ANI — düz siyah zemin
 *   · Yoğunlukla değil devasa boşlukla konuşur
 *   · Mobil: dikeyde iki eşit parça (üstte tarih, altta 3 hücre sola dayalı)
 *   · Masaüstü: tarih SAĞA yaslı asimetrik, altta 3 pul yatay
 *   · Pullar KÜÇÜK (40-64px) — tepedeki dev tarihi ezmemeli
 *   · Sarma garantisi: max-width 20ch + balance, ellipsis YASAK
 */
export interface PeakDayData {
  /** 'YYYY-MM-DD' */
  day: string
  minutes: number
  plays: number
  tracks: Array<{
    title: string
    artist: string | null
    plays: number
    image_url: string | null
  }>
}

const nf = new Intl.NumberFormat('tr-TR')

/** 'YYYY-MM-DD' → '15 MART'. UTC'de ayrıştırılır (yerel saat kaymasın). */
function bigDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return ''
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  })
    .format(new Date(Date.UTC(y, m - 1, d)))
    .toLocaleUpperCase('tr-TR')
}

export function PeakDayCard({ data }: { data: PeakDayData }) {
  const reduced = useReducedMotion()
  const spring = reduced
    ? { duration: 0 }
    : ({ type: 'spring', stiffness: 380, damping: 34 } as const)

  return (
    <div className={`${styles.frame} recap-atmosphere`}>
      <div className={styles.content}>
        {/* Üst: devasa tarih */}
        <motion.div
          className={styles.head}
          initial={reduced ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={spring}
        >
          <span className={styles.eyebrow}>EN YOĞUN GÜN</span>
          <p className={styles.date}>{bigDate(data.day)}</p>
          <p className={styles.meta}>
            {nf.format(data.minutes)}
            <span className={styles.metaUnit}>DAKİKA</span>
          </p>
        </motion.div>

        {/* Alt: minimal pullar */}
        <div className={styles.stamps}>
          {data.tracks.slice(0, 3).map((t, i) => (
            <motion.figure
              key={`${t.title}-${i}`}
              className={styles.stamp}
              initial={reduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={
                reduced ? { duration: 0 } : { ...spring, delay: 0.06 + i * 0.05 }
              }
            >
              <span className={styles.thumb}>
                <RecapImage
                  src={t.image_url}
                  className={styles.img}
                  fallback={
                    <span className={styles.imgFallback}>
                      <Music size={14} aria-hidden />
                    </span>
                  }
                />
              </span>
              <figcaption className={styles.cap}>
                <span className={styles.capTitle}>{cleanTrackTitle(t.title)}</span>
                {t.artist && <span className={styles.capArtist}>{t.artist}</span>}
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </div>
    </div>
  )
}
