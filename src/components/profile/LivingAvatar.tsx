'use client'

import { useReducedMotion } from 'motion/react'
import type { CSSProperties } from 'react'
import styles from './LivingAvatar.module.css'

export type Mood = 'Electric Indie' | 'Midnight Jazz' | 'Neon Pop' | 'Lo-fi Dawn'

interface Palette {
  bg: string
  blobA: string
  blobB: string
  blobC: string
  glow: string
}

/** Mood → renk paleti (Rosso_Profile_dc.html'den çıkarılan 4 palet). */
export const PALETTES: Record<Mood, Palette> = {
  'Electric Indie': {
    bg: '#0E0E0E',
    blobA: '#FFB000',
    blobB: '#FF5E7E',
    blobC: '#7C3AED',
    glow: 'rgba(255, 176, 0, 0.35)',
  },
  'Midnight Jazz': {
    bg: '#0B0D12',
    blobA: '#3B82F6',
    blobB: '#1E3A8A',
    blobC: '#9333EA',
    glow: 'rgba(59, 130, 246, 0.32)',
  },
  'Neon Pop': {
    bg: '#0E0A12',
    blobA: '#F472B6',
    blobB: '#22D3EE',
    blobC: '#FACC15',
    glow: 'rgba(244, 114, 182, 0.35)',
  },
  'Lo-fi Dawn': {
    bg: '#12100C',
    blobA: '#FBBF24',
    blobB: '#FB7185',
    blobC: '#34D399',
    glow: 'rgba(251, 191, 36, 0.3)',
  },
}

interface LivingAvatarProps {
  mood: Mood
  /** Animasyon hızı çarpanı (0.4–2). Yüksek = daha canlı. */
  liveliness?: number
  /** Memphis dekoratif şekilleri göster. */
  showMemphis?: boolean
}

export function LivingAvatar({
  mood,
  liveliness = 1,
  showMemphis = false,
}: LivingAvatarProps) {
  const prefersReducedMotion = useReducedMotion()
  const palette = PALETTES[mood]
  const speed = Math.min(2, Math.max(0.4, liveliness))

  const style = {
    '--anim-speed': speed,
    '--avatar-bg': palette.bg,
    '--blob-a': palette.blobA,
    '--blob-b': palette.blobB,
    '--blob-c': palette.blobC,
    '--glow': palette.glow,
  } as CSSProperties

  return (
    <div
      className={styles.avatar}
      style={style}
      role="img"
      aria-label={`Müzik kimliği görseli — ruh hali: ${mood}`}
    >
      <div className={styles.orb} aria-hidden>
        <span className={`${styles.blob} ${styles.blobA}`} />
        <span className={`${styles.blob} ${styles.blobB}`} />
        <span className={`${styles.blob} ${styles.blobC}`} />
      </div>
      <span className={styles.glow} aria-hidden />
      <span className={styles.rim} aria-hidden />

      {showMemphis && !prefersReducedMotion && (
        <>
          <span className={`${styles.memphis} ${styles.mem1}`} aria-hidden />
          <span className={`${styles.memphis} ${styles.mem2}`} aria-hidden />
        </>
      )}

      <span className={styles.moodLabel} aria-hidden>
        <span className={styles.moodDot} />
        {mood}
      </span>
    </div>
  )
}
