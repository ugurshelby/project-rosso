'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'motion/react'
import { recapCoverArtSrc, type RecapCoverArtId } from '@/lib/recap/cover-art'
import styles from './placard-card.module.css'

/**
 * Kart 10 — "The Gallery Placard" (FAZ R1.6, Plan 01 §5.6, 2026-07-25).
 *
 * Efendim'in tarifi ★ KABUL KRİTERİ:
 *   · Kapanış sahnesi: istatistik değil, bir sanat galerisinin künye PLAKETİ
 *   · Plaket keskin köşeli (border-radius 2px, brutalist esinti), kanonik glass
 *   · Zemin: dominant görselin yoğun blur'lu (32px) mistik renk bulutu
 *   · İçerik: ad + "Rosso Annual Archive, Vol. XX" + toplam dakika
 *     (Archivo Black + Geist Mono hiyerarşisi)
 *   · KABA BUTON YASAK — alt şeritte zarif "TAP TO EXPORT CANVAS" etiketi
 *     (canvas işlevi Faz R4; şimdilik yalnız görsel/konumlanma)
 *
 * Algoritmik yorum cümlesi YOK (design.md §1).
 */
export interface PlacardData {
  /** Kullanıcının görünen adı (yoksa "Rosso Dinleyicisi"). */
  displayName: string
  /** Yıllıkta cilt no ("2025" → Vol. hesaplanır); aylıkta dönem etiketi. */
  volumeLabel: string
  /** Toplam dinleme dakikası (manifesto'dan). */
  minutes: number
  /** Zemin bulutu için dönemin kapak sanatı. */
  coverArtId: RecapCoverArtId
}

const nf = new Intl.NumberFormat('tr-TR')

export function PlacardCard({ data }: { data: PlacardData }) {
  const reduced = useReducedMotion()
  const src = recapCoverArtSrc(data.coverArtId)

  return (
    <div className={styles.frame}>
      {/* Zemin: dominant görselin yoğun blur'lu mistik renk bulutu (§5.6.2). */}
      <div className={styles.cloud} aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element -- cover-card.tsx ile aynı desen */}
        <img src={src} alt="" />
      </div>
      <div className={styles.scrim} aria-hidden />

      <motion.figure
        className={styles.placard}
        initial={reduced ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={
          reduced ? { duration: 0 } : { type: 'spring', stiffness: 120, damping: 20 }
        }
      >
        <figcaption className={styles.caption}>
          <span className={styles.eyebrow}>ROSSO ANNUAL ARCHIVE · {data.volumeLabel}</span>
          <p className={styles.name}>{data.displayName}</p>
          <p className={styles.minutes}>
            {nf.format(data.minutes)}
            <span className={styles.minutesUnit}>DAKİKA</span>
          </p>
        </figcaption>
      </motion.figure>

      {/* H-FAZ 4.2 (2026-08-02): burada "TAP TO EXPORT CANVAS" yazan bir
          <span> vardı — tıklanabilir görünüp hiçbir şey yapmıyordu (R4:
          "export etiketi işlevsiz his"). Canvas export Faz R4'te; o gelene
          kadar etiket ANLAMLI bir çıkışa bağlandı. Kaba buton yasağı
          korunuyor: aynı zarif şerit, artık gerçek bir bağlantı. */}
      <Link href="/recap" className={styles.exportTag}>
        ARŞİVE DÖN
      </Link>
    </div>
  )
}
