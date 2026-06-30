import Link from 'next/link'
import { createServiceClient } from '@/lib/supabase/server'

export default async function AdminUsersPage() {
  const client = await createServiceClient()

  const { data: usersData } = await client.auth.admin.listUsers({ perPage: 500 })
  const users = usersData?.users ?? []

  const { data: connections } = await client
    .from('platform_connections')
    .select('user_id, platform, is_active')
  const connMap = new Map<string, string[]>()
  for (const c of connections ?? []) {
    if (!c.is_active) continue
    const list = connMap.get(c.user_id as string) ?? []
    list.push(c.platform as string)
    connMap.set(c.user_id as string, list)
  }

  const { data: jobs } = await client.from('export_jobs').select('user_id')
  const jobCount = new Map<string, number>()
  for (const j of jobs ?? []) {
    jobCount.set(j.user_id as string, (jobCount.get(j.user_id as string) ?? 0) + 1)
  }

  return (
    <div style={{ maxWidth: '900px' }}>
      <h1 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '24px' }}>
        Kullanıcılar ({users.length})
      </h1>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
        <thead>
          <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
            {['E-posta', 'Rol', 'Platformlar', 'Export', 'Kayıt'].map((h) => (
              <th key={h} style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {users.map((u) => {
            const platforms = connMap.get(u.id) ?? []
            const role = (u.user_metadata as Record<string, unknown>)?.role as string | undefined
            return (
              <tr key={u.id} style={{ borderBottom: '1px solid var(--admin-border)' }}>
                <td style={{ padding: '10px 8px' }}>
                  <Link
                    href={`/admin/users/${u.id}`}
                    style={{ color: 'var(--admin-accent)', textDecoration: 'none' }}
                  >
                    {u.email ?? '—'}
                  </Link>
                </td>
                <td style={{ padding: '10px 8px', color: role === 'admin' ? 'var(--admin-err)' : 'var(--admin-text-dim)' }}>
                  {role ?? 'user'}
                </td>
                <td style={{ padding: '10px 8px', fontFamily: 'monospace', fontSize: '12px' }}>
                  {platforms.join(', ') || '—'}
                </td>
                <td style={{ padding: '10px 8px' }}>{jobCount.get(u.id) ?? 0}</td>
                <td style={{ padding: '10px 8px', color: 'var(--admin-text-dim)', fontSize: '12px' }}>
                  {u.created_at ? new Date(u.created_at).toLocaleDateString('tr-TR') : '—'}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
