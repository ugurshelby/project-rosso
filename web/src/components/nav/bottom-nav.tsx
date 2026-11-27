'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Lock, Settings } from 'lucide-react'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/i18n/provider'
import { NotificationMenu } from '@/components/dashboard/notification-menu'
import type { DashboardAlert } from '@/lib/platform/dashboard-alerts.types'
import { ALWAYS_HIGHLIGHTED_HREF, MOBILE_NAV_ITEMS } from './nav-config'
import styles from './nav.module.css'

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

function isImmersiveRoute(pathname: string): boolean {
  if (pathname === '/journey') return true
  return pathname.startsWith('/recap/') && pathname.length > '/recap/'.length
}

/**
 * Mobil alt gezinme — 5 ana sekme + üst çubuksuz yüzen bildirim/ayar kapsülü.
 * Recap · Playlists · Home · Taste · History.
 */
export function BottomNav({
  lockedHrefs = [],
  alerts = [],
}: {
  lockedHrefs?: string[]
  alerts?: DashboardAlert[]
}) {
  const pathname = usePathname()
  const { t } = useT()
  if (isImmersiveRoute(pathname)) {
    return null
  }
  const settingsActive = isActive(pathname, '/settings')

  return (
    <>
      {/* Mobil yüzen cam köşe kapsülü — üst şerit olmadan bildirim ve ayarlara tek dokunuş */}
      <div className={styles.mobileFloatingUtility} role="region" aria-label={t('nav.settings')}>
        <NotificationMenu compact alerts={alerts} />
        <Link
          href="/settings"
          prefetch={false}
          className={cn(
            styles.mobileUtilityBtn,
            settingsActive && styles.mobileUtilityBtnActive,
          )}
          aria-label={t('nav.settings')}
          aria-current={settingsActive ? 'page' : undefined}
        >
          <Settings size={17} strokeWidth={settingsActive ? 2.1 : 1.75} aria-hidden />
        </Link>
      </div>

      <nav className={styles.bottomNav} aria-label={t('nav.mainMenuMobile')}>
        {MOBILE_NAV_ITEMS.map(({ href, labelKey, icon: Icon }) => {
          const active = isActive(pathname, href)
          const highlighted = href === ALWAYS_HIGHLIGHTED_HREF
          const isLocked = lockedHrefs.includes(href)
          const label = t(`nav.${labelKey}`)

          return (
            <Link
              key={href}
              href={href}
              prefetch={false}
              className={cn(
                styles.bottomItem,
                active && styles.bottomItemActive,
                highlighted && !active && styles.bottomItemHighlighted,
                isLocked && styles.navItemLocked,
              )}
              aria-current={active ? 'page' : undefined}
              title={isLocked ? `${label} (${t('nav.locked')})` : label}
            >
              <span className={styles.bottomIconPill}>
                <Icon size={20} strokeWidth={active ? 2.15 : 1.7} aria-hidden />
                {isLocked && (
                  <span className={styles.bottomLockBadge} aria-label={t('nav.locked')}>
                    <Lock size={10} aria-hidden />
                  </span>
                )}
              </span>
              <span className={styles.bottomLabel}>{label}</span>
            </Link>
          )
        })}
      </nav>
    </>
  )
}
