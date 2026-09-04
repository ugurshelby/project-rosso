import { requireAuth } from '@/lib/auth'
import { recoverIfSelfDeleted } from '@/lib/account/recovery'
import { getMyMainPhotoUrl } from '@/lib/social/my-avatar'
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
import { getUnreadMessageCount } from '@/lib/social/unread'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await requireAuth()

  await recoverIfSelfDeleted(user.id)

  const displayName =
    (user.user_metadata?.display_name as string | undefined) ??
    user.email?.split('@')[0] ??
    'User'

  const [mainPhotoUrl, phaseState, showPhasePanel, unreadCount, dashboardAlerts] = await Promise.all([
    getMyMainPhotoUrl(user.id),
    getPhaseState(user.id),
    shouldShowPhasePanel(user.id),
    getUnreadMessageCount(),
    getDashboardAlerts(user.id),
  ])
  const avatarUrl = mainPhotoUrl ?? resolveAvatarUrl(user.user_metadata)

  const lockedHrefs = Object.keys(ROUTE_CAPABILITY).filter(
    (href) => !isRouteUnlocked(href, phaseState),
  )

  void refreshPlatformTokensIfNeeded(user.id)

  return (
    <ToastProvider>
      <SidebarProvider>
          <Sidebar
            displayName={displayName}
            avatarUrl={avatarUrl}
            lockedHrefs={lockedHrefs}
          />
          <DashboardShell
            avatarUrl={avatarUrl}
            displayName={displayName}
            unreadCount={unreadCount}
            alerts={dashboardAlerts}
          >
            {children}
          </DashboardShell>
          <BottomNav lockedHrefs={lockedHrefs} />
          {showPhasePanel && <PhasePanelLazy phase={phaseState.phase} />}
      </SidebarProvider>
    </ToastProvider>
  )
}
