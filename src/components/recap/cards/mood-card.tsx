'use client'

import type { CSSProperties } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import styles from './mood-card.module.css'

export interface MoodData {
  party: number
  love: number
  sad: number
  angry: number
  unclassified: number
}

const MOODS = [
  { key: 'party' as const, label: 'COŞKU', tone: 'party' },
  { key: 'love' as const, label: 'SEVGİ', tone: 'love' },
  { key: 'sad' as const, label: 'HÜZÜN', tone: 'sad' },
  { key: 'angry' as const, label: 'ÖFKE', tone: 'angry' },
] as const

export function MoodCard({ data }: { data: MoodData }) {
  const reduced = useReducedMotion()
  const values = MOODS.map((m) => ({ ...m, value: data[m.key] }))
  const sorted = [...values].sort((a, b) => b.value - a.value)
  const dominant = sorted[0]!
  const others = sorted.slice(1)
  const max = Math.max(...values.map((v) => v.value), 1)

  const spring = reduced
    ? { duration: 0 }
    : ({ type: 'spring', stiffness: 380, damping: 34 } as const)

  return (
    <div className={styles.frame}>
      <div className={styles.field} aria-hidden>
        {values.map((m) => (
          <span
            key={m.key}
            className={`${styles.mist} ${styles[m.tone]}`}
            style={{ '--w': m.value / max } as CSSProperties}
          />
        ))}
      </div>

      <div className={styles.content}>
        <motion.div
          className={styles.heroOrb}
          initial={reduced ? false : { opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={spring}
        >
          <span className={styles.eyebrow}>dinlediğin duygular</span>
          <div className={`${styles.orb} ${styles.orbHero} ${styles[dominant.tone]}`}>
            <span className={styles.orbLabel}>{dominant.label}</span>
            <span className={styles.orbPct}>{dominant.value.toFixed(0)}%</span>
          </div>
        </motion.div>

        <motion.div
          className={styles.orbit}
          initial={reduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduced ? { duration: 0 } : { ...spring, delay: 0.06 }}
        >
          {others.map((m) => (
            <div
              key={m.key}
              className={`${styles.orb} ${styles[m.tone]}`}
              style={{ '--scale': 0.55 + (m.value / max) * 0.45 } as CSSProperties}
            >
              <span className={styles.orbLabel}>{m.label}</span>
              <span className={styles.orbPctSm}>{m.value.toFixed(0)}%</span>
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  )
}
