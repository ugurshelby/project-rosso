'use client'

import Link from 'next/link'
import styles from './journey-card.module.css'

// FAZ D (2026-07-19, big-changes.md): kilit sistemi kaldırıldı — Journey
// artık anket tamamlanmasına bağlı değil, recap verisi oldukça açık.
// Kart tek durumlu: her zaman "yolculuğa git".
export function JourneyCard() {
  return (
    <Link
      href="/journey"
      className={`${styles.card} ${styles.cardUnlocked}`}
      aria-label="Open your musical Journey"
    >
      {/* Üç katmanlı atmosfer — hepsi dekoratif, hiçbiri DOM'a içerik eklemiyor.
          Sıra önemli: ışık altta, ızgara üstünde, metin en üstte. */}
      <div className={styles.unlockedGlow} aria-hidden />
      <div className={styles.horizon} aria-hidden />
      <div className={styles.content}>
        <span className={styles.eyebrow}>Musical Journey</span>
        <span className={styles.title}>Your Journey is ready.</span>
        <p className={styles.body}>
          The story of your music across the years is waiting.
        </p>
        <span className={styles.cta}>
          Go to Journey <span className={styles.ctaArrow} aria-hidden>→</span>
        </span>
      </div>
    </Link>
  )
}
