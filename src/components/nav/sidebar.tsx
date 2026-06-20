'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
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
      <Link href="/dashboard" className={styles.logo} aria-label="Rosso — Ana sayfa">
        <span className={styles.logoWordmark}>Rosso</span>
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
              <Icon size={17} aria-hidden />
              {label}
            </Link>
          )
        })}
      </nav>

      <div className={styles.spacer} />

      <div className={styles.footer}>
        <Link
          href="/profile"
          className={cn(styles.profile, isActive(pathname, '/profile') && styles.navItemActive)}
          aria-current={isActive(pathname, '/profile') ? 'page' : undefined}
        >
          <span className={styles.avatar} aria-hidden>
            {initial}
          </span>
          <span className={styles.profileName}>{displayName}</span>
        </Link>
        <ThemeToggle />
      </div>
    </aside>
  )
}
