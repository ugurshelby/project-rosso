'use client'

import Link from 'next/link'
import { Settings } from 'lucide-react'
import { useSidebar } from '@/lib/sidebar-context'
import styles from './dashboard-shell.module.css'
import { cn } from '@/lib/cn'

/**
 * Dashboard kabuğu + global üst aksiyon şeridi.
 * Navbar'ımız sidebar olduğu için sayfa-içi sağ üst köşede ince bir aksiyon
 * şeridi durur (Gmail deseni): her sayfada aynı yerde ⚙ Ayarlar. İleride
 * bildirim/arama gibi ikonlar buraya eklenir.
 */
export function DashboardShell({ children }: { children: React.ReactNode }) {
  const { collapsed } = useSidebar()
  return (
    <main className={cn(styles.main, collapsed && styles.mainCollapsed)}>
      <div className={styles.content}>
        <div className={styles.topBar}>
          <Link href="/settings" className={styles.topAction} aria-label="Ayarlar">
            <Settings size={18} strokeWidth={1.5} aria-hidden />
          </Link>
        </div>
        {children}
      </div>
    </main>
  )
}
