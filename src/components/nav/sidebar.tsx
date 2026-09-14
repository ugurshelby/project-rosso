'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { UserAvatar } from '@/components/user-avatar'
import { cn } from '@/lib/cn'
import { NAV_ITEMS } from './nav-config'
import styles from './nav.module.css'

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

interface SidebarProps {
  displayName: string
  avatarUrl?: string | null
  /**
   * P0.3 faz kilidi: kullanıcının fazında AÇIK olmayan rotalar. Menüde
   * gösterilmez — boş/kilitli sayfaya götüren bağlantı sunmayız.
   * Sunucuda hesaplanır (layout), buraya hazır gelir.
   */
  lockedHrefs?: string[]
}

export function Sidebar({
  displayName,
  avatarUrl,
  lockedHrefs = [],
}: SidebarProps) {
  const pathname = usePathname()
  const items = NAV_ITEMS.filter((item) => !lockedHrefs.includes(item.href))
  return (
    <aside className={styles.sidebar}>
      <Link
        href="/dashboard"
        prefetch={false}
        className={styles.logo}
        aria-label="Rosso — Ana sayfa"
      >
        <span className={styles.logoWordmark}>Rosso</span>
      </Link>

      <nav className={styles.nav} aria-label="Main menu">
        {items.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href)
          return (
            <Link
              key={href}
              href={href}
              prefetch={false}
              className={cn(styles.navItem, active && styles.navItemActive)}
              aria-current={active ? 'page' : undefined}
            >
              <span className={styles.navIconWrap}>
                <Icon size={17} aria-hidden />
              </span>
              <span className={styles.navLabelText}>{label}</span>
            </Link>
          )
        })}
      </nav>

      <div className={styles.spacer} />

      <div className={styles.footer}>
        <Link
          href="/profile"
          prefetch={false}
          className={cn(
            styles.profile,
            isActive(pathname, '/profile') && styles.navItemActive
          )}
          aria-current={isActive(pathname, '/profile') ? 'page' : undefined}
        >
          <span className={styles.avatar} aria-hidden>
            <UserAvatar
              src={avatarUrl}
              name={displayName}
              alt={displayName}
              imgClassName={styles.avatarImg}
            />
          </span>
          <span className={styles.profileName}>{displayName}</span>
        </Link>
      </div>
    </aside>
  )
}
