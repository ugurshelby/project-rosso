import { requireAuth } from '@/lib/auth'
import { Sidebar } from '@/components/nav/sidebar'
import { BottomNav } from '@/components/nav/bottom-nav'
import { ToastProvider } from '@/components/ui/toast'
import { SidebarProvider } from '@/lib/sidebar-context'
import { DashboardShell } from './dashboard-shell'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await requireAuth()
  const displayName =
    (user.user_metadata?.display_name as string | undefined) ??
    user.email?.split('@')[0] ??
    'Kullanıcı'

  return (
    <ToastProvider>
      <SidebarProvider>
        <Sidebar displayName={displayName} />
        <DashboardShell>{children}</DashboardShell>
        <BottomNav />
      </SidebarProvider>
    </ToastProvider>
  )
}
