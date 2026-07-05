'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/cn'
import { MOBILE_NAV_ITEMS } from './nav-config'
import styles from './nav.module.css'

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function BottomNav() {
  const pathname = usePathname()

  return (
    <nav className={styles.bottomNav} aria-label="Ana menü (mobil)">
      {MOBILE_NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href)
        return (
          <Link
            key={href}
            href={href}
            className={cn(styles.bottomItem, active && styles.bottomItemActive)}
            aria-current={active ? 'page' : undefined}
          >
            <Icon size={20} aria-hidden />
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
