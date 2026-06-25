'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/cn'
import { NAV_ITEMS } from './nav-config'
import { useSidebar } from '@/lib/sidebar-context'
import styles from './nav.module.css'

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

interface SidebarProps {
  displayName: string
  avatarUrl?: string | null
}

export function Sidebar({ displayName, avatarUrl }: SidebarProps) {
  const pathname = usePathname()
  const { collapsed, setCollapsed } = useSidebar()
  const initial = displayName.trim().charAt(0).toUpperCase() || '?'

  return (
    <aside className={cn(styles.sidebar, collapsed && styles.sidebarCollapsed)}>
      {/* Hamburger toggle */}
      <button
        type="button"
        className={styles.hamburger}
        aria-label={collapsed ? 'Menüyü genişlet' : 'Menüyü daralt'}
        aria-expanded={!collapsed}
        onClick={() => setCollapsed(!collapsed)}
      >
        <span className={cn(styles.hLine, styles.hLine1, collapsed && styles.hLine1Open)} />
        <span className={cn(styles.hLine, styles.hLine2, collapsed && styles.hLine2Open)} />
        <span className={cn(styles.hLine, styles.hLine3, collapsed && styles.hLine3Open)} />
      </button>

      <Link
        href="/dashboard"
        className={styles.logo}
        aria-label="Rosso — Ana sayfa"
      >
        {collapsed ? (
          <span className={styles.logoMark} aria-hidden>R</span>
        ) : (
          <span className={styles.logoWordmark}>Rosso</span>
        )}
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
              title={collapsed ? label : undefined}
            >
              <Icon size={17} aria-hidden />
              {!collapsed && label}
            </Link>
          )
        })}
      </nav>

      <div className={styles.spacer} />

      <div className={styles.footer}>
        <Link
          href="/profile"
          className={cn(
            styles.profile,
            isActive(pathname, '/profile') && styles.navItemActive
          )}
          aria-current={isActive(pathname, '/profile') ? 'page' : undefined}
          title={collapsed ? displayName : undefined}
        >
          <span className={styles.avatar} aria-hidden>
            {avatarUrl ? (
              <Image
                src={avatarUrl}
                alt={displayName}
                width={28}
                height={28}
                className={styles.avatarImg}
                unoptimized
              />
            ) : (
              initial
            )}
          </span>
          {!collapsed && (
            <span className={styles.profileName}>{displayName}</span>
          )}
        </Link>
      </div>
    </aside>
  )
}
