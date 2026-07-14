'use client'

import { useRouter } from 'next/navigation'
import { motion, useReducedMotion } from 'motion/react'
import type { JourneyLockStatus } from '@/lib/journey/read'
import styles from './journey-card.module.css'

const SPRING = { type: 'spring' as const, stiffness: 380, damping: 34 }

interface JourneyCardProps {
  lock: JourneyLockStatus
}

function buildProgressMessage(lock: JourneyLockStatus): string {
  const remaining = lock.questionsTotal - lock.questionsAnswered
  if (remaining <= 0) return 'Yolculuğun hazır.'
  return `Kilidi açmak için ${remaining} soru daha (${lock.questionsAnswered}/${lock.questionsTotal})`
}

export function JourneyCard({ lock }: JourneyCardProps) {
  const router = useRouter()
  const reduced = useReducedMotion()

  if (lock.unlocked) {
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
        <div className={styles.unlockedGlow} aria-hidden />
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

  return (
    <motion.button
      type="button"
      className={`${styles.card} ${styles.cardLocked}`}
      onClick={() => router.push('/journey')}
      layout={!reduced}
      whileHover={reduced ? undefined : { scale: 1.01 }}
      whileTap={reduced ? undefined : { scale: 0.99 }}
      transition={SPRING}
      aria-label="Müzikal yolculuk kilitli — açmak için ritüeli tamamla"
    >
      <div className={styles.lockIcon} aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      </div>
      <div className={styles.content}>
        <span className={styles.eyebrow}>Müzikal Yolculuk</span>
        <span className={styles.title}>Henüz kapalı</span>
        <p className={styles.body}>{buildProgressMessage(lock)}</p>
        <span className={styles.cta}>Kilidi aç →</span>
      </div>
    </motion.button>
  )
}
