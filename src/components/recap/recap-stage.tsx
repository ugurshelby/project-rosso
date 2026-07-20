'use client'

import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'
import { useSidebar } from '@/lib/sidebar-context'
import { cn } from '@/lib/cn'
import styles from './recap-stage.module.css'

/**
 * RecapStage — story-deck'in TEK sahne kontratı (FAZ R0/R0.1, 2026-07-20).
 *
 * recap-journey-design.md §1: story-deck üç ayrı turda "tam viewport, scroll
 * yok" kuralını bozdu çünkü yükseklik yönetimi her kartın kendi CSS'ine
 * dağılmıştı. Bu bileşen tek doğruluk kaynağıdır: kartlar yalnız İÇERİK
 * verir, kendi height/overflow kararı ALMAZ.
 *
 * 🔴 R0.1 (dördüncü tur): kontrat doğruydu ama sahne DashboardShell'in
 * padding/max-width'i içinde yaşadığı için scroll sürüyordu. Artık sahne
 * `position: fixed` ile kabuktan KAÇAR (bkz. CSS). Sidebar'ın altına
 * girmemek için masaüstünde soldan sidebar genişliği kadar içeri alınır.
 *
 * Kontrat: .stage (fixed, viewport) → .motionLayer (height:100% ALIR —
 * geçmişte bir motion.div yükseklik almayıp zinciri kırmıştı) → .cardShell
 * → children (kart, height'ını miras alır, override etmez).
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
  const { collapsed } = useSidebar()

  return (
    <div className={cn(styles.stage, collapsed && styles.stageSidebarCollapsed)}>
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
