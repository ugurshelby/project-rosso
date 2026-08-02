'use client'

import { motion, useReducedMotion } from 'motion/react'
import { RecapImage } from './recap-image'
import styles from './top-artists-card.module.css'

/**
 * Kart 3 — "The Split Multi-Frame / Kare Hücre Matrisi" (FAZ R1.1).
 *
 * ★ Efendim'in kutsal kuralı: görsel 1:1, kenarlardan TEK PİKSEL kesilmez.
 *   Önceki sürüm `object-fit: cover` ile dikey şeritlerde yüzleri kırpıyordu
 *   (Palaye Royale grubu, Mavi Gri üyeleri kayboluyordu) → CONTAIN.
 *
 * Yerleşim (CSS `@media` kırılımı — R1.2'de `@container`dan çevrildi):
 *   Mobil     : 5 yatay satır, solda kare pul + sağda ad/çalma
 *   Tablet    : 2×3 bento matrisi (Top 1 geniş hücre)
 *   Masaüstü  : dikey 5 sütun, üstte kare görsel + altta dikey ad
 *
 * 🔴 R1.1'de masaüstü kırılımı HİÇ uygulanmıyordu: `.frame` hem
 * `container-type: size` ile container'ı kuruyor hem de `@container`
 * sorgusunda kendini hedefliyordu. Bir eleman kendi container'ını
 * sorgulayamaz — kural düştü, sanatçılar yatay şeritlerde kırpıldı.
 */
export interface TopArtist {
  name: string
  plays: number
  image_url: string | null
  /**
   * A13.3 — gerçek dinleme SAATİ. Yalnız #1 için gelir ve yalnız orada
   * gösterilir: plan "#1 vurgusu + dinleme saati" diyor, beş satıra birden
   * saat basmak vurguyu dağıtırdı.
   *
   * ⚠ Çalma sayısından farklı bir gerçeği söyler: 2 dakikalık şarkının 100
   * kez çalınması, 8 dakikalıkın 40 kez çalınmasından az zaman eder.
   */
  hours?: number | null
}

const nf = new Intl.NumberFormat('tr-TR')

export function TopArtistsCard({ artists }: { artists: TopArtist[] }) {
  const reduced = useReducedMotion()

  return (
    <div className={styles.frame}>
      {artists.map((artist, i) => (
        <motion.div
          key={`${artist.name}-${i}`}
          className={styles.row}
          initial={reduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            reduced
              ? { duration: 0 }
              : { type: 'spring', stiffness: 380, damping: 34, delay: i * 0.05 }
          }
        >
          <div className={styles.thumb}>
            <RecapImage src={artist.image_url} fallback={null} />
          </div>
          <div className={styles.meta}>
            <p className={styles.rank}>{String(i + 1).padStart(2, '0')}</p>
            <h2 className={styles.name}>{artist.name}</h2>
            <p className={styles.plays}>
              {nf.format(artist.plays)} ÇALMA
              {/* A13.3 — saat yalnız #1'de; vurgu dağılmasın. */}
              {i === 0 && artist.hours ? (
                <span className={styles.hours}> · {artist.hours.toFixed(1)} SAAT</span>
              ) : null}
            </p>
          </div>
        </motion.div>
      ))}
    </div>
  )
}
