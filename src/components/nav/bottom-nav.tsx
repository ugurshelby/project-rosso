'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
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
 * Mobil alt gezinme — **STATİK 5 madde**.
 *
 * Kişisel Rosso: Sosyal yerine Journey (imza ürün).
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
  const items = MOBILE_NAV_ITEMS.filter((item) => !lockedHrefs.includes(item.href))

  return (
    <nav className={styles.bottomNav} aria-label="Main menu (mobile)">
      {items.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href)
        const highlighted = href === ALWAYS_HIGHLIGHTED_HREF

        return (
          <Link
            key={href}
            href={href}
            prefetch={false}
            className={cn(
              styles.bottomItem,
              active && styles.bottomItemActive,
              highlighted && !active && styles.bottomItemHighlighted,
            )}
            aria-current={active ? 'page' : undefined}
          >
            <span className={styles.navIconWrap}>
              <Icon size={20} aria-hidden />
            </span>
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
