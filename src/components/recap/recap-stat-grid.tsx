'use client'

import { motion, useReducedMotion } from 'motion/react'
import styles from './recap-stat-grid.module.css'

export interface RecapStatCellData {
  value: string
  label: string
  /** Tür adı gibi küçük harf değerler */
  variant?: 'default' | 'genre'
}

export function RecapStatGrid({
  cells,
  className,
  animate = true,
}: {
  cells: RecapStatCellData[]
  className?: string
  /** false → year-matrix gibi dış animasyon kullanan kartlar */
  animate?: boolean
}) {
  const reduced = useReducedMotion() ?? false
  const stagger = reduced ? 0 : 0.05

  if (cells.length === 0) return null

  return (
    <div className={`${styles.grid} ${className ?? ''}`} role="list">
      {cells.map((cell, i) => {
        const valueClass = cell.variant === 'genre' ? styles.valueGenre : styles.value
        const inner = (
          <>
            <span className={valueClass}>{cell.value}</span>
            <span className={styles.label}>{cell.label}</span>
          </>
        )

        if (!animate || reduced) {
          return (
            <div key={`${cell.label}-${i}`} className={styles.cell} role="listitem">
              {inner}
            </div>
          )
        }

        return (
          <motion.div
            key={`${cell.label}-${i}`}
            className={styles.cell}
            role="listitem"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.45,
              delay: stagger * i,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            {inner}
          </motion.div>
        )
      })}
    </div>
  )
}
