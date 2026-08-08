'use client'

import { useRouter } from 'next/navigation'
import { motion, useReducedMotion } from 'motion/react'
import styles from './journey-card.module.css'

const SPRING = { type: 'spring' as const, stiffness: 380, damping: 34 }

// FAZ D (2026-07-19, big-changes.md): kilit sistemi kaldırıldı — Journey
// artık anket tamamlanmasına bağlı değil, recap verisi oldukça açık.
// Kart tek durumlu: her zaman "yolculuğa git".
export function JourneyCard() {
  const router = useRouter()
  const reduced = useReducedMotion()

  return (
    <motion.button
      type="button"
      className={`${styles.card} ${styles.cardUnlocked}`}
      onClick={() => router.push('/journey')}
      layout={!reduced}
      initial={reduced ? false : { scale: 1 }}
      whileHover={reduced ? undefined : { scale: 1.01 }}
      whileTap={reduced ? undefined : { scale: 0.99 }}
      transition={SPRING}
      aria-label="Müzikal yolculuğunu aç"
    >
      {/* Üç katmanlı atmosfer — hepsi dekoratif, hiçbiri DOM'a içerik eklemiyor.
          Sıra önemli: ışık altta, ızgara üstünde, metin en üstte. */}
      <div className={styles.unlockedGlow} aria-hidden />
      <div className={styles.horizon} aria-hidden />
      <div className={styles.content}>
        <span className={styles.eyebrow}>Müzikal Yolculuk</span>
        <span className={styles.title}>Yolculuğun hazır.</span>
        <p className={styles.body}>
          Müziğinin yıllar içindeki hikâyesi seni bekliyor.
        </p>
        <span className={styles.cta}>Yolculuğa git →</span>
      </div>
    </motion.button>
  )
}
