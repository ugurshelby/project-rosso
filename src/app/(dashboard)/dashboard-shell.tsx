'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import { useSidebar } from '@/lib/sidebar-context'
import { DashboardTopActions } from '@/components/dashboard/dashboard-top-actions'
import styles from './dashboard-shell.module.css'
import { cn } from '@/lib/cn'
import '@/styles/dashboard-atmosphere.css'

/** Journey ve Recap story-deck — topBar yok, içerik tam yükseklik. `/recap` liste sayfası dahil değil. */
function isImmersiveRoute(pathname: string): boolean {
  if (pathname === '/journey') return true
  return pathname.startsWith('/recap/') && pathname.length > '/recap/'.length
}

/**
 * Sohbet thread'i (`/messages/[id]`) — Instagram DM deseni: tek üst bar, tam
 * yükseklik. Liste sayfası (`/messages`) dahil DEĞİL; o normal dashboard sayfası.
 * Immersive'den ayrı tutulur: journey/recap kendi zeminini boyar, sohbet kabuk
 * zeminini korur — yalnız padding ve topBar'dan muaftır.
 */
function isChatThreadRoute(pathname: string): boolean {
  return pathname.startsWith('/messages/') && pathname.length > '/messages/'.length
}

/** FAZ DASHBOARD-REDESIGN (2026-08-13): yalnız Ana Sayfa geniş container alır
 *  — 3-kolonlu Bento bunu gerektirir, diğer dashboard rotaları dokunulmaz. */
function isDashboardHomeRoute(pathname: string): boolean {
  return pathname === '/dashboard'
}

/**
 * Dashboard kabuğu + global üst aksiyon şeridi.
 * Navbar'ımız sidebar olduğu için sayfa-içi sağ üst köşede ince bir aksiyon
 * şeridi durur (Gmail deseni): her sayfada aynı yerde ⚙ Ayarlar. İleride
 * bildirim/arama gibi ikonlar buraya eklenir.
 *
 * Mode switch (2026-07-18, Efendim madde: Date/Music Mode) — yalnız mobilde
 * görünür (desktop sidebar zaten tüm sayfaları gösterir, dokunulmadı).
 * Sağ üstte Ayarlar'ın yanına, hamburger'in (sol üst) simetriği olarak
 * yerleşir — sade, tek dokunuşluk, keşfedilebilir.
 */
export function DashboardShell({
  children,
  unreadCount = 0,
  avatarUrl = null,
  displayName = 'Profil',
}: {
  children: React.ReactNode
  /** Bildirim rozeti — sunucuda hesaplanıp layout'tan geçer. */
  unreadCount?: number
  /** Üst şerit avatarı (2026-08-08) — sidebar ile AYNI kaynak. */
  avatarUrl?: string | null
  displayName?: string
}) {
  const { collapsed } = useSidebar()
  const pathname = usePathname()
  const immersive = isImmersiveRoute(pathname)
  const chatThread = isChatThreadRoute(pathname)
  const dashboardHome = isDashboardHomeRoute(pathname)
  const journeyImmersive = pathname === '/journey'

  useEffect(() => {
    if (!journeyImmersive) return
    document.body.classList.add('journey-immersive')
    return () => document.body.classList.remove('journey-immersive')
  }, [journeyImmersive])

  // Sohbet thread'i tam yükseklik yaşar — bottom nav ve kabuk boşluğu CSS'ten
  // bu sınıfla kapanır (recap/journey ile aynı kontrat).
  useEffect(() => {
    if (!chatThread) return
    document.body.classList.add('chat-thread-open')
    return () => document.body.classList.remove('chat-thread-open')
  }, [chatThread])

  return (
    <main
      className={cn(
        styles.main,
        collapsed && styles.mainCollapsed,
        immersive && styles.mainImmersive,
        chatThread && styles.mainChat,
      )}
    >
      {/* Her zaman aynı DOM — immersive'de CSS ile gizlenir (hydration uyumu). */}
      <div className="dash-atmosphere" aria-hidden>
        <div className="dash-atmosphere__accent" />
        <div className="dash-atmosphere__warm" />
        <div className="dash-atmosphere__cool" />
        <div className="dash-atmosphere__spot" />
        <div className="dash-atmosphere__vignette" />
      </div>
      <div
        className={cn(
          styles.content,
          immersive && styles.contentImmersive,
          chatThread && styles.contentChat,
          dashboardHome && styles.contentDashboard,
        )}
      >
        {/* Sohbet thread'inde bu şerit yok — aksiyonlar sohbet header'ında. */}
        {!immersive && !chatThread && (
          <div className={styles.topBar}>
            <DashboardTopActions
              unreadCount={unreadCount}
              avatarUrl={avatarUrl}
              displayName={displayName}
            />
          </div>
        )}
        {children}
      </div>
    </main>
  )
}
