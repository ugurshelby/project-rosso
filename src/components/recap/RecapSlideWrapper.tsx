'use client'

import { useRef } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import type { Period } from '@/lib/analytics/engine'

const PERIOD_ORDER: Period[] = ['week', 'month', 'year', 'alltime']

interface RecapSlideWrapperProps {
  period: Period
  children: React.ReactNode
}

export function RecapSlideWrapper({ period, children }: RecapSlideWrapperProps) {
  const reduced = useReducedMotion()
  const prevPeriodRef = useRef<Period>(period)
  const prevPeriod = prevPeriodRef.current

  const prevIdx = PERIOD_ORDER.indexOf(prevPeriod)
  const currIdx = PERIOD_ORDER.indexOf(period)
  const direction = currIdx >= prevIdx ? 1 : -1

  if (prevPeriod !== period) {
    prevPeriodRef.current = period
  }

  const variants = {
    enter: (dir: number) => ({
      x: reduced ? 0 : dir * 40,
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
    },
    exit: (dir: number) => ({
      x: reduced ? 0 : dir * -40,
      opacity: 0,
    }),
  }

  return (
    <div style={{ position: 'relative', overflow: 'hidden' }}>
      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={period}
          custom={direction}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{
            x: reduced ? { duration: 0 } : { type: 'spring', stiffness: 320, damping: 38 },
            opacity: { duration: reduced ? 0.1 : 0.18 },
          }}
          style={{ width: '100%' }}
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
