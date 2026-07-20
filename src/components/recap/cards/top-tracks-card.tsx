'use client'

import { motion, useReducedMotion } from 'motion/react'
import styles from './top-tracks-card.module.css'

/**
 * Kart 4 — "Katmanlı Glassmorphic Raf" (FAZ R1.1).
 *
 * ★ Efendim'in kutsal kuralı: albüm kapağı 1:1, TEK PİKSEL kesilmez.
 *   Önceki sürüm kapağı satır zeminine `cover` ile yayıyordu → tanınmıyordu.
 *   Artık kapak net bir kare pul; blur'lu kopyası yalnız renk zemini.
 *
 * Yerleşim (CSS `@media` kırılımı — R1.2'de `@container`dan çevrildi; bir
 * eleman kendi kurduğu container'ı sorgulayamadığı için `.frame` kuralları
 * sessizce düşüyordu):
 *   Mobil    : 5 satır; solda kare pul, sağda başlık + çalma sayısı
 *   ≥900px   : üst yarıda 5 kare kapak yan yana, alt yarıda editorial liste
 *              (tarif: "şeritlerin çok ince kalma sorununu çözmek için")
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
      {/* ≥900px'te görünen kapak dizisi; mobilde `display: none`. */}
      <div className={styles.covers}>
        {tracks.map((track, i) => (
          <motion.div
            key={`cover-${track.title}-${i}`}
            className={styles.coverCell}
            initial={reduced ? false : { opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              reduced
                ? { duration: 0 }
                : { type: 'spring', stiffness: 380, damping: 34, delay: i * 0.045 }
            }
          >
            {track.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element -- journey-view.tsx ile aynı desen
              <img src={track.image_url} alt="" />
            ) : null}
          </motion.div>
        ))}
      </div>

      <div className={styles.list}>
        {tracks.map((track, i) => (
          <motion.div
            key={`${track.title}-${i}`}
            className={styles.row}
            initial={reduced ? false : { opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              reduced
                ? { duration: 0 }
                : { type: 'spring', stiffness: 380, damping: 34, delay: i * 0.045 }
            }
          >
            {track.image_url ? (
              <div className={styles.bg}>
                {/* eslint-disable-next-line @next/next/no-img-element -- journey-view.tsx ile aynı desen */}
                <img src={track.image_url} alt="" />
              </div>
            ) : null}
            <div className={styles.glass} />

            <div className={styles.thumb}>
              {track.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element -- journey-view.tsx ile aynı desen
                <img src={track.image_url} alt="" />
              ) : null}
            </div>

            <div className={styles.text}>
              <p className={styles.rank}>{String(i + 1).padStart(2, '0')}</p>
              <h2 className={styles.title}>{track.title}</h2>
              {track.artist ? <p className={styles.artist}>{track.artist}</p> : null}
            </div>
            <span className={styles.plays}>{nf.format(track.plays)} ÇALMA</span>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
