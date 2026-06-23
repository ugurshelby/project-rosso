'use client'

import { useSidebar } from '@/lib/sidebar-context'
import styles from './dashboard-shell.module.css'
import { cn } from '@/lib/cn'

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const { collapsed } = useSidebar()
  return (
    <main className={cn(styles.main, collapsed && styles.mainCollapsed)}>
      <div className={styles.content}>{children}</div>
    </main>
  )
}
