'use client'

import { motion, useReducedMotion } from 'motion/react'
import styles from './top-albums-card.module.css'

/**
 * A13.6 — "Top Albümler" kartı (P6, 2026-08-02).
 * Otorite: docs/design/katmanlar/recap-journey-design.md
 *
 * ── SINGLE TUZAĞI ──────────────────────────────────────────────────────────
 * `recap_top_albums` (0192) aynı albümden ≥3 FARKLI şarkı şartı koyar. Ham
 * sıralama single'ları albüm gibi gösteriyordu — ölçümde "Cambaz" (1 şarkı)
 * ve "Lose My Mind" (1 şarkı) ilk 8'deydi. Kart "en çok dinlediğin albümler"
 * derken single listesi göstermemeli.
 *
 * ── TASARIM ────────────────────────────────────────────────────────────────
 * · 1:1 kilidi · ellipsis YASAK (albüm adı sarar) · dikey yazım YASAK
 * · Sıra numarası accent almaz (§3.1: sayı durum değil)
 * · **Yorum cümlesi YOK** — liste + saat, sıfat yok
 */

export interface TopAlbum {
  album: string
  artist: string
  distinctTracks: number
  plays: number
  hours: number
}

export function TopAlbumsCard({ albums }: { albums: TopAlbum[] }) {
  const reduced = useReducedMotion()

  const spring = reduced
    ? { duration: 0 }
    : ({ type: 'spring', stiffness: 380, damping: 34 } as const)

  return (
    <div className={styles.frame}>
      <div className={styles.glow} />

      <div className={styles.content}>
        <motion.span
          className={styles.eyebrow}
          initial={reduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={spring}
        >
          BAŞTAN SONA DİNLEDİKLERİN
        </motion.span>

        <ol className={styles.list}>
          {albums.map((a, i) => (
            <motion.li
              key={`${a.album}-${a.artist}`}
              className={styles.row}
              initial={reduced ? false : { opacity: 0, x: -14 }}
              animate={{ opacity: 1, x: 0 }}
              transition={reduced ? { duration: 0 } : { ...spring, delay: 0.05 * (i + 1) }}
            >
              <span className={styles.rank}>{String(i + 1).padStart(2, '0')}</span>
              <span className={styles.info}>
                {/* Albüm adı uzun olabilir → sarar, kesilmez. */}
                <span className={styles.album}>{a.album}</span>
                <span className={styles.artist}>{a.artist}</span>
              </span>
              <span className={styles.numbers}>
                <span className={styles.hours}>{a.hours.toFixed(1)}</span>
                <span className={styles.hoursUnit}>SA</span>
              </span>
            </motion.li>
          ))}
        </ol>
      </div>
    </div>
  )
}
