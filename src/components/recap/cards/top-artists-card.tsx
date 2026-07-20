'use client'

import { motion, useReducedMotion } from 'motion/react'
import styles from './top-artists-card.module.css'

/**
 * Kart 3 — "The Line-up Grid / Premium Konser Posteri" (FAZ R1, 2026-07-20).
 *
 * Efendim'in tarifi ★ KABUL KRİTERİ:
 *   · 5 sanatçı alt alta listelenmez — ekran dikeyde 5 ince SÜTUNA bölünür
 *   · Sanatçı fotoğrafı doğrudan tasarımın zemini (object-fit: cover)
 *   · Çerçeve / border / shadow KESİNLİKLE yok
 *   · İsimler DİKEY (writing-mode), Archivo Black, devasa
 *   · Altında Geist Mono ile çalma sayısı
 *   · Motion: 5 sütun ortadan dışa doğru yelpaze gibi açılır (spring)
 */
export interface TopArtist {
  name: string
  plays: number
  image_url: string | null
}

const nf = new Intl.NumberFormat('tr-TR')

export function TopArtistsCard({ artists }: { artists: TopArtist[] }) {
  const reduced = useReducedMotion()
  const mid = (artists.length - 1) / 2

  return (
    <div className={styles.frame}>
      {artists.map((artist, i) => (
        <motion.div
          key={`${artist.name}-${i}`}
          className={styles.column}
          // Yelpaze: ortadaki sütun ilk, kenarlar sonra açılır.
          initial={reduced ? false : { opacity: 0, scaleY: 0.86 }}
          animate={{ opacity: 1, scaleY: 1 }}
          transition={
            reduced
              ? { duration: 0 }
              : {
                  type: 'spring',
                  stiffness: 380,
                  damping: 34,
                  delay: Math.abs(i - mid) * 0.055,
                }
          }
        >
          {artist.image_url ? (
            <div className={styles.photo}>
              {/* eslint-disable-next-line @next/next/no-img-element -- journey-view.tsx ile aynı desen */}
              <img src={artist.image_url} alt="" />
            </div>
          ) : (
            <div className={styles.photoFallback} />
          )}
          <div className={styles.scrim} />
          <span className={styles.rank}>{String(i + 1).padStart(2, '0')}</span>
          <div className={styles.label}>
            <h2 className={styles.name}>{artist.name}</h2>
            <p className={styles.plays}>{nf.format(artist.plays)} ÇALMA</p>
          </div>
        </motion.div>
      ))}
    </div>
  )
}
