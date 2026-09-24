'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Lock } from 'lucide-react'
import { cn } from '@/lib/cn'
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
 * Mobil alt gezinme — **STATİK 5 sekme**.
 * Playlists · Recap · Home · Social · History.
 * Kilitli sekmeler gizlenmez, mühür rozetiyle yerinde durur.
 */
export function BottomNav({
  lockedHrefs = [],
}: {
  lockedHrefs?: string[]
}) {
  const pathname = usePathname()
  if (isImmersiveRoute(pathname)) {
    return null
  }
  const items = MOBILE_NAV_ITEMS

  return (
    <nav className={styles.bottomNav} aria-label="Main menu (mobile)">
      {items.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href)
        const highlighted = href === ALWAYS_HIGHLIGHTED_HREF
        const isLocked = lockedHrefs.includes(href)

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
            title={isLocked ? `${label} (Locked)` : label}
          >
            <span className={styles.navIconWrap}>
              <Icon size={20} aria-hidden />
              {isLocked && (
                <span className={styles.bottomLockBadge} aria-label="Locked">
                  <Lock size={10} aria-hidden />
                </span>
              )}
            </span>
            {label}
          </Link>
        )
      })}
    </nav>
  )
}

