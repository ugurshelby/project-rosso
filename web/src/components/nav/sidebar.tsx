'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { Lock, Settings } from 'lucide-react'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/i18n/provider'
import { NotificationMenu } from '@/components/dashboard/notification-menu'
import type { DashboardAlert } from '@/lib/platform/dashboard-alerts.types'
import { NAV_ITEMS } from './nav-config'
import styles from './nav.module.css'

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

function isImmersiveRoute(pathname: string): boolean {
  if (pathname === '/journey') return true
  return pathname.startsWith('/recap/') && pathname.length > '/recap/'.length
}

interface SidebarProps {
  /**
   * Faz kilidi rotaları: menüde gizlenmez, kilit rozetiyle gösterilir.
   * Tıklandığında kilit kabuğuyla sayfa yapısını sergiler.
   */
  lockedHrefs?: string[]
  /** Sistem ve platform bildirimleri — yan menüdeki bildirim panelinde açılır. */
  alerts?: DashboardAlert[]
}

export function Sidebar({
  lockedHrefs = [],
  alerts = [],
}: SidebarProps) {
  const pathname = usePathname()
  const { t } = useT()
  const [notifOpen, setNotifOpen] = useState(false)

  if (isImmersiveRoute(pathname)) {
    return null
  }

  const settingsActive = isActive(pathname, '/settings')

  return (
    <aside
      className={cn(styles.sidebar, notifOpen && styles.sidebarPinned)}
      aria-label={t('nav.mainMenu')}
    >
      {/* Genişlemiş durum gölgesi — yalnız opacity ile GPU katmanında açılır */}
      <div className={styles.sidebarShadow} aria-hidden />
      {/* Kapalı ray kenar çizgisi (x=68px) */}
      <div className={styles.sidebarRailEdge} aria-hidden />

      {/* Sabit 228px içerik paneli: yalnız GPU clip-path ile açılıp kapanır (0 reflow) */}
      <div className={styles.sidebarPanel}>
        <Link
          href="/dashboard"
          prefetch={false}
          className={styles.logo}
          aria-label={t('nav.logoHome')}
        >
          <span className={styles.logoMark} aria-hidden>
            <Image
              src="/brand/rosso-mark.png"
              alt=""
              width={28}
              height={28}
              className={styles.logoImage}
              priority
            />
          </span>
          <span className={styles.logoWordmark}>Rosso</span>
        </Link>

        <nav className={styles.nav} aria-label={t('nav.mainMenu')}>
          {NAV_ITEMS.map(({ href, labelKey, icon: Icon }) => {
            const active = isActive(pathname, href)
            const isLocked = lockedHrefs.includes(href)
            const label = t(`nav.${labelKey}`)

            return (
              <Link
                key={href}
                href={href}
                prefetch={false}
                className={cn(
                  styles.navItem,
                  active && styles.navItemActive,
                  isLocked && styles.navItemLocked,
                )}
                aria-current={active ? 'page' : undefined}
                title={isLocked ? `${label} (${t('nav.locked')})` : label}
              >
                <span className={styles.navIconWrap}>
                  <Icon size={18} strokeWidth={active ? 2.1 : 1.75} aria-hidden />
                </span>
                <span className={styles.navLabelText}>{label}</span>
                {isLocked && (
                  <span className={styles.navLockBadge} aria-label={t('nav.locked')}>
                    <Lock size={12} aria-hidden />
                  </span>
                )}
              </Link>
            )
          })}
        </nav>

        <div className={styles.spacer} />

        <div className={styles.footer}>
          <NotificationMenu
            variant="sidebar"
            alerts={alerts}
            label={t('dashboard.notifications.title')}
            onOpenChange={setNotifOpen}
          />

          <Link
            href="/settings"
            prefetch={false}
            className={cn(
              styles.navItem,
              settingsActive && styles.navItemActive,
            )}
            aria-current={settingsActive ? 'page' : undefined}
            title={t('nav.settings')}
          >
            <span className={styles.navIconWrap}>
              <Settings size={18} strokeWidth={settingsActive ? 2.1 : 1.75} aria-hidden />
            </span>
            <span className={styles.navLabelText}>{t('nav.settings')}</span>
          </Link>
        </div>
      </div>
    </aside>
  )
}
