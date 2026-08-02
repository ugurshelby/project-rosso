'use client'

import Link from 'next/link'
import { Settings, Heart, Music2 } from 'lucide-react'
import { useNavMode } from '@/lib/nav-mode-context'
import { cn } from '@/lib/cn'
import styles from './dashboard-top-actions.module.css'

/**
 * Dashboard üst aksiyonları — mode switch (Date/Music) + Ayarlar.
 *
 * İki yerde kullanılır:
 *   1. `DashboardShell` üst şeridi (normal sayfalar)
 *   2. Sohbet thread header'ı (`compact`) — orada ayrı şerit dikey alan israfı
 *
 * Mode switch yalnız mobilde görünür: desktop sidebar zaten tüm sayfaları
 * gösterir, oradaki toggle gereksiz.
 */
export function DashboardTopActions({ compact = false }: { compact?: boolean }) {
  const { mode, setMode } = useNavMode()

  return (
    <div className={cn(styles.actions, compact && styles.actionsCompact)}>
      <div className={styles.modeSwitch} role="group" aria-label="Navigasyon modu">
        <button
          type="button"
          className={cn(styles.modeBtn, mode === 'date' && styles.modeBtnActive)}
          aria-pressed={mode === 'date'}
          aria-label="Date modu"
          onClick={() => setMode('date')}
        >
          <Heart size={15} strokeWidth={1.75} aria-hidden />
        </button>
        <button
          type="button"
          className={cn(styles.modeBtn, mode === 'music' && styles.modeBtnActive)}
          aria-pressed={mode === 'music'}
          aria-label="Music modu"
          onClick={() => setMode('music')}
        >
          <Music2 size={15} strokeWidth={1.75} aria-hidden />
        </button>
      </div>
      <Link href="/settings" className={styles.topAction} aria-label="Ayarlar">
        <Settings size={compact ? 17 : 18} strokeWidth={1.5} aria-hidden />
      </Link>
    </div>
  )
}
