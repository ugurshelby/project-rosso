'use client'

import Link from 'next/link'
import { Settings, Heart, Music2 } from 'lucide-react'
import { useSidebar } from '@/lib/sidebar-context'
import { useNavMode } from '@/lib/nav-mode-context'
import styles from './dashboard-shell.module.css'
import { cn } from '@/lib/cn'

/**
 * Dashboard kabuğu + global üst aksiyon şeridi.
 * Navbar'ımız sidebar olduğu için sayfa-içi sağ üst köşede ince bir aksiyon
 * şeridi durur (Gmail deseni): her sayfada aynı yerde ⚙ Ayarlar. İleride
 * bildirim/arama gibi ikonlar buraya eklenir.
 *
 * Mode switch (2026-07-18, Efendim madde: Date/Music Mode) — yalnız mobilde
 * görünür (desktop sidebar zaten tüm sayfaları gösterir, dokunulmadı).
 * Sağ üstte Ayarlar'ın yanına, hamburger'in (sol üst) simetriği olarak
 * yerleşir — sade, tek dokunuşluk, keşfedilebilir.
 */
export function DashboardShell({ children }: { children: React.ReactNode }) {
  const { collapsed } = useSidebar()
  const { mode, setMode } = useNavMode()
  return (
    <main className={cn(styles.main, collapsed && styles.mainCollapsed)}>
      <div className={styles.content}>
        <div className={styles.topBar}>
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
            <Settings size={18} strokeWidth={1.5} aria-hidden />
          </Link>
        </div>
        {children}
      </div>
    </main>
  )
}
