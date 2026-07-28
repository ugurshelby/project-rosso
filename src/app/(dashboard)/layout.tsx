import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { hasOnboarded } from '@/lib/social/onboarding'
import { recoverIfSelfDeleted } from '@/lib/account/recovery'
import { getMyMainPhotoUrl } from '@/lib/social/my-avatar'
import { getUnreadMessageCount } from '@/lib/social/unread'
import { refreshSpotifyToken, refreshYouTubeToken } from '@/lib/platform-auth'
import { Sidebar } from '@/components/nav/sidebar'
import { resolveAvatarUrl } from '@/components/user-avatar'
import { BottomNav } from '@/components/nav/bottom-nav'
import { ToastProvider } from '@/components/ui/toast'
import { SidebarProvider } from '@/lib/sidebar-context'
import { NavModeProvider } from '@/lib/nav-mode-context'
import { DashboardShell } from './dashboard-shell'

const REFRESH_BUFFER_MS = 10 * 60 * 1000 // 10 dakika kala refresh et

async function refreshPlatformTokensIfNeeded(userId: string): Promise<void> {
  const supabase = await createClient()
  const { data: connections } = await supabase
    .from('platform_connections')
    .select('platform, access_token, refresh_token, token_expires')
    .eq('user_id', userId)
    .eq('is_active', true)

  if (!connections?.length) return

  const now = Date.now()
  for (const conn of connections) {
    if (!conn.token_expires || !conn.refresh_token) continue
    const expiresAt = new Date(conn.token_expires).getTime()
    if (expiresAt - now > REFRESH_BUFFER_MS) continue // henüz gerek yok

    if (conn.platform === 'spotify') {
      const tokens = await refreshSpotifyToken(conn.refresh_token)
      if (!tokens) continue
      const payload: {
        access_token: string
        token_expires: string
        refresh_token?: string
      } = {
        access_token: tokens.access_token,
        token_expires: new Date(now + tokens.expires_in * 1000).toISOString(),
      }
      if (tokens.refresh_token) payload.refresh_token = tokens.refresh_token
      await supabase.from('platform_connections').update(payload)
        .eq('user_id', userId).eq('platform', 'spotify')
    }

    if (conn.platform === 'yt_music') {
      const tokens = await refreshYouTubeToken(conn.refresh_token)
      if (!tokens) continue
      const payload: {
        access_token: string
        token_expires: string
        refresh_token?: string
      } = {
        access_token: tokens.access_token,
        token_expires: new Date(now + tokens.expires_in * 1000).toISOString(),
      }
      if (tokens.refresh_token) payload.refresh_token = tokens.refresh_token
      await supabase.from('platform_connections').update(payload)
        .eq('user_id', userId).eq('platform', 'yt_music')
    }
  }
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await requireAuth()

  // ── Paralel guard'lar (2026-07-28 performans turu) ────────────────────────────
  // Eskiden bu iki iş SERİ await'lenıyordu (recovery → onboarding), her sayfa
  // gezişinde iki ardışık ağ turu ödüyordu. İkisi farklı kolonlara bakar
  // (recovery: social_profiles.deleted_at yazar; onboarding: onboarded_at okur),
  // recovery'nin yazması onboarding okumasını değiştirmez → güvenle paralel.
  //   • recoverIfSelfDeleted: kendi hesabını soft-delete edip 30 gün içinde geri
  //     dönen kullanıcı = vazgeçti → otomatik geri al (admin silmesi geçmez).
  //   • hasOnboarded: profilini kurmamış kullanıcıyı /onboarding'e yolla.
  //     (/onboarding bu route grubunun DIŞINDA → sonsuz redirect imkânsız.)
  const [, onboarded] = await Promise.all([
    recoverIfSelfDeleted(user.id),
    hasOnboarded(user.id),
  ])

  if (!onboarded) {
    redirect('/onboarding')
  }

  const displayName =
    (user.user_metadata?.display_name as string | undefined) ??
    user.email?.split('@')[0] ??
    'Kullanıcı'

  // Avatar + okunmamış mesaj sayısı birbirinden bağımsız → paralel çekilir
  // (eskiden seri: avatar await → unread await, iki ağ turu peş peşe).
  const [mainPhotoUrl, unreadCount] = await Promise.all([
    getMyMainPhotoUrl(user.id),
    getUnreadMessageCount(),
  ])
  const avatarUrl = mainPhotoUrl ?? resolveAvatarUrl(user.user_metadata)

  // Token 10 dakika içinde dolacaksa arka planda sessizce yenile
  void refreshPlatformTokensIfNeeded(user.id)

  return (
    <ToastProvider>
      <SidebarProvider>
        <NavModeProvider>
          <Sidebar displayName={displayName} avatarUrl={avatarUrl} unreadCount={unreadCount} />
          <DashboardShell>{children}</DashboardShell>
          <BottomNav unreadCount={unreadCount} />
        </NavModeProvider>
      </SidebarProvider>
    </ToastProvider>
  )
}
