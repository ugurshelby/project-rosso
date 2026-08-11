import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth'
import { hasOnboarded } from '@/lib/social/onboarding'
import { recoverIfSelfDeleted } from '@/lib/account/recovery'
import { getMyMainPhotoUrl } from '@/lib/social/my-avatar'
import { getUnreadMessageCount } from '@/lib/social/unread'
import {
  getPhaseState,
  isRouteUnlocked,
  shouldShowPhasePanel,
  ROUTE_CAPABILITY,
} from '@/lib/phase/read'
import { PhasePanelLazy } from '@/components/phase/phase-panel-lazy'
import { refreshPlatformTokensIfNeeded } from '@/lib/services/token-refresh'
import { getDashboardAlerts } from '@/lib/platform/dashboard-alerts'
import { Sidebar } from '@/components/nav/sidebar'
import { resolveAvatarUrl } from '@/components/user-avatar'
import { BottomNav } from '@/components/nav/bottom-nav'
import { ToastProvider } from '@/components/ui/toast'
import { SidebarProvider } from '@/lib/sidebar-context'
import { DashboardShell } from './dashboard-shell'
import { DashboardStatusBanners } from '@/components/dashboard/dashboard-status-banners'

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

  // Avatar + okunmamış mesaj + faz durumu + faz paneli birbirinden bağımsız →
  // paralel çekilir (eskiden seri: avatar await → unread await, iki ağ turu).
  // P0.3: faz durumu `cache()`'li — sayfalar aynı istekte tekrar sorgulamaz.
  //
  // 2026-07-30 (Aşama 1, Bulgu 0.2-A): `shouldShowPhasePanel` bu listeye
  // ALINDI — eskiden dördüncü, SERİ bir ağ turu ödüyordu (28 dashboard
  // sayfasının hepsinde). Görünürde `phaseState.phase`'e bağımlıydı, ama
  // fonksiyon o değeri kendi içinde `getPhaseState`'ten okuyabiliyor ve o
  // `cache()`'li → aynı istekte ek sorgu YOK, yalnızca bir tur kazanç.
  const [mainPhotoUrl, unreadCount, phaseState, showPhasePanel] = await Promise.all([
    getMyMainPhotoUrl(user.id),
    getUnreadMessageCount(),
    getPhaseState(user.id),
    shouldShowPhasePanel(user.id),
  ])
  const avatarUrl = mainPhotoUrl ?? resolveAvatarUrl(user.user_metadata)

  // Faz kilidi: kullanıcının fazında açık OLMAYAN rotalar menüden gizlenir.
  // Boş/kilitli sayfaya götüren bağlantı sunmayız (plan §P0.3).
  const lockedHrefs = Object.keys(ROUTE_CAPABILITY).filter(
    (href) => !isRouteUnlocked(href, phaseState),
  )

  // Token 10 dakika içinde dolacaksa arka planda sessizce yenile (şifreli DB yolu).
  void refreshPlatformTokensIfNeeded(user.id)

  const dashboardAlerts = await getDashboardAlerts(user.id)

  return (
    <ToastProvider>
      <SidebarProvider>
          <DashboardStatusBanners alerts={dashboardAlerts} />
          <Sidebar
            displayName={displayName}
            avatarUrl={avatarUrl}
            unreadCount={unreadCount}
            lockedHrefs={lockedHrefs}
          />
          {/* Bildirim rozeti üst şeritte — Date/Music toggle'ın yerini aldı. */}
          <DashboardShell
            unreadCount={unreadCount}
            avatarUrl={avatarUrl}
            displayName={displayName}
          >
            {children}
          </DashboardShell>
          <BottomNav unreadCount={unreadCount} lockedHrefs={lockedHrefs} />
          {showPhasePanel && <PhasePanelLazy phase={phaseState.phase} />}
      </SidebarProvider>
    </ToastProvider>
  )
}
