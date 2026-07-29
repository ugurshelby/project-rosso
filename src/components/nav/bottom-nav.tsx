'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/cn'
import { useNavMode } from '@/lib/nav-mode-context'
import { MOBILE_NAV_ITEMS_DATE, MOBILE_NAV_ITEMS_MUSIC } from './nav-config'
import styles from './nav.module.css'

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function BottomNav({
  unreadCount = 0,
  lockedHrefs = [],
}: {
  unreadCount?: number
  /** P0.3 faz kilidi — kullanıcının fazında açık olmayan rotalar (sunucuda hesaplanır). */
  lockedHrefs?: string[]
}) {
  const pathname = usePathname()
  const { mode } = useNavMode()
  const base = mode === 'music' ? MOBILE_NAV_ITEMS_MUSIC : MOBILE_NAV_ITEMS_DATE
  // Kilitli maddeler çıkarılır. Alt menü esnek (space-between) — 5'ten az madde
  // kalması düzeni bozmaz; boş slot yerine kalanlar yayılır.
  const items = base.filter((item) => !lockedHrefs.includes(item.href))

  return (
    <nav className={styles.bottomNav} aria-label="Ana menü (mobil)">
      {items.map(({ href, label, icon: Icon }) => {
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
