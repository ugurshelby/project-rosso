import Link from 'next/link'
import { AutoRefreshBar } from './auto-refresh-bar'

const NAV_ITEMS = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/users', label: 'Users' },
  { href: '/admin/jobs', label: 'Jobs' },
  { href: '/admin/system', label: 'System' },
  { href: '/admin/platform-sync', label: 'Platform sync' },
]

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Auth (Katman 1: rol, Katman 2: PIN) middleware.ts'te kontrol edilir.
  return (
    <div className="admin-root">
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
        {process.env.NEXT_PUBLIC_ROSSO_APP_URL && (
          <div style={{ marginTop: 'auto', padding: '20px 16px 0' }}>
            <a
              href={process.env.NEXT_PUBLIC_ROSSO_APP_URL}
              style={{ color: 'var(--admin-text-dim)', fontSize: '12px', textDecoration: 'none' }}
            >
              ← Back to Rosso ↗
            </a>
          </div>
        )}
      </nav>

      <main style={{ flex: 1, padding: '32px', overflowY: 'auto' }}>
        <AutoRefreshBar />
        {children}
      </main>
    </div>
  )
}
