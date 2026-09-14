'use client'

import Link from 'next/link'
import { Settings } from 'lucide-react'
import { NotificationMenu } from './notification-menu'
import { AvatarMenu } from './avatar-menu'
import type { DashboardAlert } from '@/lib/platform/dashboard-alerts.types'
import { cn } from '@/lib/cn'
import styles from './dashboard-top-actions.module.css'

export function DashboardTopActions({
  compact = false,
  unreadCount = 0,
  avatarUrl = null,
  displayName = 'Profil',
  alerts = [],
}: {
  compact?: boolean
  /** Sosyal etkileşim + bildirim sayacı; 0 ise rozet çizilmez. */
  unreadCount?: number
  /** Profil fotoğrafı — yoksa `UserAvatar` baş harf fallback'i çizer. */
  avatarUrl?: string | null
  /** Erişilebilir ad; baş harf fallback'i de bundan üretilir. */
  displayName?: string
  /** Sistem ve platform uyarıları (senkron gecikmesi, cooldown vb.) */
  alerts?: DashboardAlert[]
}) {
  return (
    <div className={cn(styles.actions, compact && styles.actionsCompact)}>
      <NotificationMenu
        compact={compact}
        unreadCount={unreadCount}
        alerts={alerts}
      />

      <Link href="/settings" prefetch={false} className={styles.topAction} aria-label="Settings">
        <Settings size={compact ? 17 : 18} strokeWidth={1.5} aria-hidden />
      </Link>

      {/* Avatar EN SAĞDA (Efendim: seçenek A) — Spotify deseni. */}
      <AvatarMenu avatarUrl={avatarUrl} displayName={displayName} compact={compact} />
    </div>
  )
}
