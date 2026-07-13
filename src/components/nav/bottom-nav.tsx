'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/cn'
import { MOBILE_NAV_ITEMS } from './nav-config'
import styles from './nav.module.css'

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function BottomNav({ unreadCount = 0 }: { unreadCount?: number }) {
  const pathname = usePathname()

  return (
    <nav className={styles.bottomNav} aria-label="Ana menü (mobil)">
      {MOBILE_NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href)
        const showBadge = href === '/messages' && unreadCount > 0
        return (
          <Link
            key={href}
            href={href}
            className={cn(styles.bottomItem, active && styles.bottomItemActive)}
            aria-current={active ? 'page' : undefined}
          >
            <span className={styles.navIconWrap}>
              <Icon size={20} aria-hidden />
              {showBadge && (
                <span className={styles.navBadge} aria-hidden>
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </span>
            {label}
            {showBadge && <span className="sr-only">{unreadCount} okunmamış</span>}
          </Link>
        )
      })}
    </nav>
  )
}
