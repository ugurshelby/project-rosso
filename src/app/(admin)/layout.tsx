import 'server-only'
import './admin-theme.css'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { getCurrentUser } from '@/lib/auth'
import { verifyAdminSession } from '@/lib/admin/auth'

const NAV_ITEMS = [
  { href: '/admin', label: 'Gösterge' },
  { href: '/admin/users', label: 'Kullanıcılar' },
  { href: '/admin/jobs', label: 'Jobs' },
  { href: '/admin/system', label: 'Sistem' },
]

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Katman 1: Oturum + rol (app_metadata — kullanıcı kendi değiştiremez)
  const user = await getCurrentUser()
  if (!user) redirect('/login?next=/admin')
  const role = (user.app_metadata as Record<string, unknown>)?.role
  if (role !== 'admin') redirect('/dashboard')

  // Katman 2: PIN cookie
  // Not: /admin/verify, route group DIŞINDA (src/app/admin/verify) tanımlı —
  // bu layout'u miras almaz, sonsuz redirect döngüsü oluşmaz.
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get('admin_session')?.value ?? ''
  const validSession = sessionToken ? await verifyAdminSession(sessionToken) : false
  if (!validSession) redirect('/admin/verify')

  return (
    <div className="admin-root">
      {/* Sidebar */}
      <nav
        style={{
          width: '200px',
          borderRight: '1px solid var(--admin-border)',
          padding: '24px 0',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
          flexShrink: 0,
        }}
      >
        <div style={{ padding: '0 16px 20px', color: 'var(--admin-text-dim)', fontSize: '11px', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          Admin
        </div>
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            style={{
              display: 'block',
              padding: '8px 16px',
              color: 'var(--admin-text)',
              textDecoration: 'none',
              fontSize: '14px',
            }}
          >
            {item.label}
          </Link>
        ))}
        <div style={{ marginTop: 'auto', padding: '20px 16px 0' }}>
          <Link
            href="/dashboard"
            style={{ color: 'var(--admin-text-dim)', fontSize: '12px', textDecoration: 'none' }}
          >
            ← Kullanıcı paneli
          </Link>
        </div>
      </nav>

      {/* İçerik */}
      <main style={{ flex: 1, padding: '32px', overflowY: 'auto' }}>
        {children}
      </main>
    </div>
  )
}
