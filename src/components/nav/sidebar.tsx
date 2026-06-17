'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Disc3 } from 'lucide-react'
import { cn } from '@/lib/cn'
import { ThemeToggle } from '@/components/theme/theme-toggle'
import { NAV_ITEMS } from './nav-config'
import styles from './nav.module.css'

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function Sidebar({ displayName }: { displayName: string }) {
  const pathname = usePathname()
  const initial = displayName.trim().charAt(0).toUpperCase() || '?'

  return (
    <aside className={styles.sidebar}>
      <Link href="/dashboard" className={styles.logo}>
        <Disc3 className={styles.logoMark} size={24} aria-hidden />
        Rosso
      </Link>

      <nav className={styles.nav} aria-label="Ana menü">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href)
          return (
            <Link
              key={href}
              href={href}
              className={cn(styles.navItem, active && styles.navItemActive)}
              aria-current={active ? 'page' : undefined}
            >
              <Icon size={20} aria-hidden />
              {label}
            </Link>
          )
        })}
      </nav>

      <div className={styles.spacer} />

      <div className={styles.footer}>
        <div className={styles.profile}>
          <span className={styles.avatar} aria-hidden>
            {initial}
          </span>
          <span className={styles.profileName}>{displayName}</span>
        </div>
        <ThemeToggle />
      </div>
    </aside>
  )
}
