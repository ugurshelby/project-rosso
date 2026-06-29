'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { User } from 'lucide-react'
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
      {MOBILE_NAV_ITEMS.map(({ href, label, icon: Icon }, index) => {
        const active = isActive(pathname, href)
        const isCenter = index === 2
        const isProfile = href === '/profile'
        const NavIcon = isProfile ? User : Icon
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              styles.bottomItem,
              active && styles.bottomItemActive,
              isCenter && styles.bottomItemCenter,
            )}
            aria-current={active ? 'page' : undefined}
          >
            <NavIcon size={isCenter ? 24 : 20} aria-hidden />
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
