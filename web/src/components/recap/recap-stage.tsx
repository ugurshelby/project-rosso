'use client'

import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, type ReactNode } from 'react'
import styles from './recap-stage.module.css'

const RECAP_EASE = [0.23, 1, 0.32, 1] as const

/**
 * RecapStage — story-deck'in TEK sahne kontratı + yönlü GPU geçişi.
 * Full transform string ile donanım hızlandırmalı geçiş (animate skill §4).
 */
export function RecapStage({
  cardKey,
  direction = 1,
  children,
  touchHandlers,
}: {
  cardKey: string
  /** 1 = ileri (sağdan gelir), -1 = geri (soldan gelir). */
  direction?: 1 | -1
  children: ReactNode
  touchHandlers?: {
    onTouchStart: (e: React.TouchEvent) => void
    onTouchEnd: (e: React.TouchEvent) => void
  }
}) {
  const reduced = useReducedMotion()

  useEffect(() => {
    document.body.classList.add('recap-stage-open')
    return () => document.body.classList.remove('recap-stage-open')
  }, [])

  const enterTransform = `translateX(${direction * 24}px) scale(0.985)`
  const exitTransform = `translateX(${direction * -18}px) scale(0.985)`

  return (
    <div
      className={styles.stage}
      onTouchStart={touchHandlers?.onTouchStart}
      onTouchEnd={touchHandlers?.onTouchEnd}
    >
      <AnimatePresence initial={false} mode="popLayout">
        <motion.div
          key={cardKey}
          className={styles.motionLayer}
          initial={
            reduced
              ? { opacity: 0 }
              : { opacity: 0, transform: enterTransform }
          }
          animate={
            reduced
              ? { opacity: 1 }
              : { opacity: 1, transform: 'translateX(0px) scale(1)' }
          }
          exit={
            reduced
              ? { opacity: 0 }
              : { opacity: 0, transform: exitTransform }
          }
          transition={
            reduced
              ? { duration: 0.14, ease: 'easeOut' }
              : { duration: 0.28, ease: RECAP_EASE }
          }
        >
          <div className={styles.cardShell}>{children}</div>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
