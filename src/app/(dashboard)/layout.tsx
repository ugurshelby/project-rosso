import { requireAuth } from '@/lib/auth'
import { Sidebar } from '@/components/nav/sidebar'
import { BottomNav } from '@/components/nav/bottom-nav'
import { ToastProvider } from '@/components/ui/toast'
import styles from './dashboard-shell.module.css'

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
      <Sidebar displayName={displayName} />
      <main className={styles.main}>
        <div className={styles.content}>{children}</div>
      </main>
      <BottomNav />
    </ToastProvider>
  )
}
