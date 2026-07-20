'use client'

import { motion, useReducedMotion } from 'motion/react'
import styles from './top-tracks-card.module.css'

/**
 * Kart 4 — "The Vinyl Sleeves / Plak Rafı" (FAZ R1, 2026-07-20).
 *
 * Efendim'in tarifi ★ KABUL KRİTERİ — Kart 3'ten bilinçli ayrışma:
 *   · Dikey sütun değil, yatay 5 SATIR ("plak rafları" hissi)
 *   · Albüm kapağı arkada ama YOĞUN glass paneli (blur 24px) altında →
 *     soyut renk patlaması; Kart 3'ün çiğ fotoğraf odağından mistik dokuya
 *   · Solda devasa şarkı adı, sağda Geist Mono çalma sayısı
 *   · Motion: stor perde gibi yukarıdan aşağıya stagger (200ms altı)
 */
export interface TopTrack {
  title: string
  artist: string | null
  plays: number
  image_url: string | null
}

const nf = new Intl.NumberFormat('tr-TR')

export function TopTracksCard({ tracks }: { tracks: TopTrack[] }) {
  const reduced = useReducedMotion()

  return (
    <div className={styles.frame}>
      {tracks.map((track, i) => (
        <motion.div
          key={`${track.title}-${i}`}
          className={styles.row}
          // Stor perde: yukarıdan aşağıya sırayla düşer.
          initial={reduced ? false : { opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            reduced
              ? { duration: 0 }
              : { type: 'spring', stiffness: 380, damping: 34, delay: i * 0.045 }
          }
        >
          {track.image_url ? (
            <div className={styles.cover}>
              {/* eslint-disable-next-line @next/next/no-img-element -- journey-view.tsx ile aynı desen */}
              <img src={track.image_url} alt="" />
            </div>
          ) : (
            <div className={styles.coverFallback} />
          )}
          <div className={styles.glass} />

          <span className={styles.rank}>{String(i + 1).padStart(2, '0')}</span>
          <div className={styles.text}>
            <h2 className={styles.title}>{track.title}</h2>
            {track.artist ? <p className={styles.artist}>{track.artist}</p> : null}
          </div>
          <span className={styles.plays}>{nf.format(track.plays)} ÇALMA</span>
        </motion.div>
      ))}
    </div>
  )
}
