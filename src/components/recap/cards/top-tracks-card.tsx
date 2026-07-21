'use client'

import { motion, useReducedMotion } from 'motion/react'
import { cleanTrackTitle } from '@/lib/recap/clean-title'
import styles from './top-tracks-card.module.css'

/**
 * Kart 4 — "Bütünleşik Premium Liste" (FAZ R1.3).
 *
 * ★ Efendim'in kutsal kuralı: albüm kapağı 1:1, TEK PİKSEL kesilmez.
 *
 * 🔴 R1.2'de ekran ikiye bölünmüştü: üstte 5 bağımsız kare pul, altta düz
 *    liste. Efendim: "Görsel ile veri arasındaki bağ kopuk. Her satır kendi
 *    içinde görsel + metin + metrik üçlüsünü TEK BİR BÜTÜN olarak taşımalı."
 *    → Ayrı kapak dizisi söküldü; tek satır düzeni tüm kırılımlarda geçerli.
 *
 * 🔴 İsim kesilmesi — Efendim'in seçtiği yol: Smart Wrap (Çözüm B).
 *    Başlık sarar, altına sanatçı düşer; ellipsis YOK. Dinamik font
 *    ölçekleme (Çözüm A) JS ölçümü ister ve kısa isimleri de küçültürdü.
 *
 * Yerleşim:
 *   Mobil  : satır zemininde blur'lu kapak kopyası + cam katman
 *   ≥900px : blur/cam kapanır, satırlar tek bir editorial listenin şeritleri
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
              {/* Süsleme ekleri basılmadan temizlenir (plan §4.1) — 'feat.',
                  '- Remix', '(From "…")'. Tireli gerçek adlar korunur. */}
              <h2 className={styles.title}>{cleanTrackTitle(track.title)}</h2>
              {track.artist ? <p className={styles.artist}>{track.artist}</p> : null}
            </div>
            <span className={styles.plays}>{nf.format(track.plays)} ÇALMA</span>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
