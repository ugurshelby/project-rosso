'use client'

import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'
import styles from './recap-stage.module.css'

/**
 * RecapStage — story-deck'in TEK sahne kontratı (FAZ R0, 2026-07-20).
 *
 * recap-journey-design.md §1: story-deck üç ayrı turda "tam viewport, scroll
 * yok" kuralını bozdu çünkü yükseklik yönetimi her kartın kendi CSS'ine
 * dağılmıştı. Bu bileşen tek doğruluk kaynağıdır: kartlar yalnız İÇERİK
 * verir, kendi height/overflow kararı ALMAZ.
 *
 * Kontrat: .stage (100dvh) → .motionLayer (height:100%, height ALIR — geçmişte
 * burada bir motion.div yükseklik almayıp zinciri kırmıştı) → .cardShell
 * (height:100%) → children (kart, kendi height'ını miras alır, override etmez).
 */
export function RecapStage({
  cardKey,
  children,
}: {
  /** Kart değiştiğinde AnimatePresence'ın yeni kartı algılaması için. */
  cardKey: string
  children: ReactNode
}) {
  const reduced = useReducedMotion()

  return (
    <div className={styles.stage}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={cardKey}
          className={styles.motionLayer}
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduced ? undefined : { opacity: 0 }}
          transition={
            reduced
              ? { duration: 0 }
              : { type: 'spring', stiffness: 380, damping: 34 }
          }
        >
          <div className={styles.cardShell}>{children}</div>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
