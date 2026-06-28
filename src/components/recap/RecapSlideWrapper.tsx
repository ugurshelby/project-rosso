'use client'

import { useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import type { Period } from '@/lib/analytics/engine'

const PERIOD_ORDER: Period[] = ['week', 'month', 'year', 'alltime']

interface RecapSlideWrapperProps {
  period: Period
  children: React.ReactNode
}

export function RecapSlideWrapper({ period, children }: RecapSlideWrapperProps) {
  const reduced = useReducedMotion()
  const [dirState, setDirState] = useState<{ from: Period; dir: number }>({
    from: period,
    dir: 1,
  })

  let direction = dirState.dir
  if (dirState.from !== period) {
    direction =
      PERIOD_ORDER.indexOf(period) >= PERIOD_ORDER.indexOf(dirState.from) ? 1 : -1
    setDirState({ from: period, dir: direction })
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
