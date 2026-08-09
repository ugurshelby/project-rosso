'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { UserAvatar } from '@/components/user-avatar'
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
  unreadCount?: number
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
  unreadCount = 0,
  lockedHrefs = [],
}: SidebarProps) {
  const pathname = usePathname()
  const { collapsed, setCollapsed } = useSidebar()
  const items = NAV_ITEMS.filter((item) => !lockedHrefs.includes(item.href))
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
        {items.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href)
          /*
           * 🔴 FAZ 10.6 (ölçüldü 2026-08-09): burası `'/messages'` diyordu,
           * ama o rota FAZ 2'de `/social`'a taşındı ve geriye yalnız 301
           * yönlendirmesi kaldı — `NAV_ITEMS` içinde `/messages` **yok**.
           * Yani koşul hiçbir zaman doğru olmuyordu: sidebar rozeti web'de
           * HİÇ görünmedi. `bottom-nav.tsx` doğru rotaya bakıyordu; iki
           * yüzey birbirinden sessizce ayrışmış.
           */
          const showBadge = href === '/social' && unreadCount > 0
          return (
            <Link
              key={href}
              href={href}
              className={cn(styles.navItem, active && styles.navItemActive)}
              aria-current={active ? 'page' : undefined}
              title={collapsed ? label : undefined}
            >
              <span className={styles.navIconWrap}>
                <Icon size={17} aria-hidden />
                {showBadge && (
                  <span className={styles.navBadge} aria-hidden>
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </span>
              {!collapsed && label}
              {!collapsed && showBadge && <span className="sr-only">{unreadCount} okunmamış</span>}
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
            <UserAvatar
              src={avatarUrl}
              name={displayName}
              alt={displayName}
              imgClassName={styles.avatarImg}
            />
          </span>
          {!collapsed && (
            <span className={styles.profileName}>{displayName}</span>
          )}
        </Link>
      </div>
    </aside>
  )
}
