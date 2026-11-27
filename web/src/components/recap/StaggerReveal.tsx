'use client'

import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'

interface StaggerRevealProps {
  children: ReactNode
  className?: string
}

const EASE_OUT_STRONG = [0.23, 1, 0.32, 1] as const

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.045,
      delayChildren: 0.03,
    },
  },
}

const item = {
  hidden: { opacity: 0, transform: 'translateY(10px)' },
  show: {
    opacity: 1,
    transform: 'translateY(0px)',
    transition: {
      duration: 0.26,
      ease: EASE_OUT_STRONG,
    },
  },
}

export function StaggerReveal({ children, className }: StaggerRevealProps) {
  const reduced = useReducedMotion() ?? false

  return (
    <motion.div
      className={className}
      variants={container}
      initial={reduced ? false : 'hidden'}
      animate="show"
    >
      {children}
    </motion.div>
  )
}

export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  const reduced = useReducedMotion() ?? false

  return (
    <motion.div
      className={className}
      variants={reduced ? undefined : item}
      initial={reduced ? false : undefined}
      animate={reduced ? { opacity: 1 } : undefined}
    >
      {children}
    </motion.div>
  )
}
