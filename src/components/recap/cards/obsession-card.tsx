'use client'

import { motion, useReducedMotion } from 'motion/react'
import styles from './obsession-card.module.css'

/**
 * A13.5 — "Takıntı" kartı (P6, 2026-08-02).
 * Otorite: docs/design/katmanlar/recap-journey-design.md
 *
 * ── AHA ANI NEDEN YOĞUNLAŞMA ───────────────────────────────────────────────
 * `recap_obsession` (0193) en çok çalınanı değil, en YOĞUN çalınanı bulur.
 * İlk sürüm (0192) "Nightcall, 122 çalma" diyordu — ama o 122 çalma 342 güne
 * yayılmıştı; yıl boyu düzenli dinlenen bir şarkı kimseye "aa!" dedirtmez.
 * Düzeltilince "Sun — 98 çalmanın 65'i tek ayda" çıktı. AHA anı budur.
 *
 * ── TASARIM ────────────────────────────────────────────────────────────────
 * · 1:1 kilidi · ellipsis YASAK (şarkı adı sarar, kesilmez)
 * · Dikey yazım YASAK · dikey merkez varsayılan
 * · **Yorum cümlesi YOK**: "Bu şarkıya takılmışsın" demiyoruz. Sayılar
 *   konuşuyor — 65 çalma / 30 gün. Anlamı okuyan kurar.
 */

export interface ObsessionData {
  title: string
  artist: string
  plays: number
  hours: number
  /** Dönemin toplam dinlemesinin yüzde kaçı. */
  sharePct: number
  /** İlk ve son çalma arası gün. */
  spanDays: number
  /** En yoğun 30 günlük penceredeki çalma. */
  peakWindowPlays: number
  /** O pencerenin başlangıcı — 'YYYY-MM-DD'. */
  peakWindowStart: string | null
}

const nf = new Intl.NumberFormat('tr-TR')

/** 'YYYY-MM-DD' → 'TEMMUZ 2025'. UTC — yerel saat kaymasın. */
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
      <div className={styles.glow} />

      <div className={styles.content}>
        <motion.div
          className={styles.head}
          initial={reduced ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={spring}
        >
          <span className={styles.eyebrow}>SAPLANDIĞIN ŞARKI</span>
          {/* Ellipsis yok: uzun ad sarar. clamp+cqi ile ölçek sınırlanır. */}
          <p className={styles.title}>{data.title}</p>
          <p className={styles.artist}>{data.artist}</p>
        </motion.div>

        <motion.div
          className={styles.stats}
          initial={reduced ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduced ? { duration: 0 } : { ...spring, delay: 0.08 }}
        >
          {/* Asıl sayı: yoğunlaşma. Kartın tüm iddiası bu. */}
          <div className={styles.big}>
            <span className={styles.bigNum}>{nf.format(data.peakWindowPlays)}</span>
            <span className={styles.bigUnit}>KEZ · 30 GÜNDE</span>
          </div>

          <dl className={styles.meta}>
            <div className={styles.metaItem}>
              <dt className={styles.metaLabel}>Toplam</dt>
              <dd className={styles.metaValue}>{nf.format(data.plays)}</dd>
            </div>
            <div className={styles.metaItem}>
              <dt className={styles.metaLabel}>Saat</dt>
              <dd className={styles.metaValue}>{data.hours.toFixed(1)}</dd>
            </div>
            {donem && (
              <div className={styles.metaItem}>
                <dt className={styles.metaLabel}>Zirve</dt>
                <dd className={styles.metaValue}>{donem}</dd>
              </div>
            )}
          </dl>
        </motion.div>
      </div>
    </div>
  )
}
