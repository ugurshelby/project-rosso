'use client'

import { motion, useReducedMotion } from 'motion/react'
import { recapCoverArtSrc, type RecapCoverArtId } from '@/lib/recap/cover-art'
import styles from './cover-card.module.css'

/**
 * Kart 1 — "Kitap Kapağı / Prestijli Dergi Kapağı" (FAZ R0.1, 2026-07-20).
 *
 * Efendim'in tarifi ★ KABUL KRİTERİDİR — maddeler tek tek karşılanır:
 *   · "Bu kart bir veri kartı değil, bir KAPI" → tek nesne: dönem + künye
 *   · Devasa, jilet gibi net yıl (Archivo Black), sola yaslı asimetrik
 *   · Yıl sayısının HEMEN ALTINDA Geist Mono künye etiketi
 *   · Görsel ham/çiğ basılmaz: progressive blur + yoğun scrim → soyut,
 *     derin, "rengini görselden alan lüks kumaş" (CSS'te)
 *   · Motion AYRIŞIR: zemin yumuşak spring ile açılır, yıl "kağıda
 *     basılıyormuş gibi" SERT ve kararlı bir opaklıkla oturur
 *
 * Algoritmik yorum cümlesi YOK (design.md §1 kalıcı felsefe kararı).
 */
export function CoverCard({
  title,
  coverArtId,
  issueLabel,
}: {
  /** Yıllıkta "2025", aylıkta "Aralık 2026". */
  title: string
  coverArtId: RecapCoverArtId
  /** "ANNUAL ARCHIVE" | "MONTHLY ISSUE" — donmuş payload'dan gelir. */
  issueLabel: string
}) {
  const reduced = useReducedMotion()

  return (
    <div className={styles.frame}>
      {/* Zemin: yumuşak spring ile açılır (tarif: "arka plan rengi yavaşça
          soft bir spring animasyonuyla açılırken"). */}
      <motion.div
        className={styles.art}
        initial={reduced ? false : { opacity: 0, scale: 1.04 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={
          reduced ? { duration: 0 } : { type: 'spring', stiffness: 60, damping: 22 }
        }
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- journey-view.tsx ile aynı desen */}
        <img src={recapCoverArtSrc(coverArtId)} alt="" />
      </motion.div>

      <div className={styles.blurLayer} />
      <div className={styles.scrim} />

      <div className={styles.content}>
        {/* Yıl: SERT ve kararlı fade — spring/yaylanma YOK, kağıda basılır gibi.
            Zeminden sonra gelsin diye küçük gecikme; süre kısa, easing keskin. */}
        <motion.h1
          className={styles.title}
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={
            reduced
              ? { duration: 0 }
              : { duration: 0.22, delay: 0.18, ease: [0.9, 0, 0.1, 1] }
          }
        >
          {title}
        </motion.h1>

        <motion.p
          className={styles.issueLabel}
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={
            reduced ? { duration: 0 } : { duration: 0.3, delay: 0.34, ease: 'easeOut' }
          }
        >
          {issueLabel}
        </motion.p>
      </div>
    </div>
  )
}
