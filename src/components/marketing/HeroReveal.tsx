'use client'

import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'

interface HeroRevealProps {
  children: ReactNode
  delay?: number
  className?: string
}

export function HeroReveal({ children, delay = 0, className }: HeroRevealProps) {
  const reduced = useReducedMotion()

  if (reduced) {
    return <div className={className}>{children}</div>
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        type: 'spring',
        stiffness: 280,
        damping: 36,
        delay,
      }}
    >
      {children}
    </motion.div>
  )
}
