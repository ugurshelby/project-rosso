import Link from 'next/link'
import { createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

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

  // Sosyal profiller (username + keşfedilebilirlik + silinmiş işareti).
  const { data: socials } = await client
    .from('social_profiles')
    .select('user_id, username, is_discoverable, deleted_at')
  const socialMap = new Map<
    string,
    { username: string; discoverable: boolean; deletedAt: string | null }
  >()
  for (const s of socials ?? []) {
    socialMap.set(s.user_id, {
      username: s.username,
      discoverable: s.is_discoverable,
      deletedAt: s.deleted_at,
    })
  }

  // Organik kullanıcılar test verisi içinde kaybolmasın: önce onlar (Aşama D / D2).
  const isTestUser = (u: (typeof users)[number]) =>
    Boolean((u.user_metadata as Record<string, unknown>)?.is_test)
  const organic = users.filter((u) => !isTestUser(u))
  const test = users.filter(isTestUser)

  return (
    <div style={{ maxWidth: '900px' }}>
      <h1 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '4px' }}>
        Kullanıcılar ({users.length})
      </h1>
      <div style={{ fontSize: '12px', color: 'var(--admin-text-dim)', marginBottom: '24px' }}>
        {organic.length} gerçek · {test.length} test
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
        <thead>
          <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
            {['E-posta', 'Sosyal', 'Rol', 'Platformlar', 'Export', 'Kayıt'].map((h) => (
              <th key={h} style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {organic.map((u) => (
            <UserRow
              key={u.id}
              user={u}
              isTest={false}
              social={socialMap.get(u.id)}
              platforms={connMap.get(u.id) ?? []}
              exportCount={jobCount.get(u.id) ?? 0}
            />
          ))}

          {test.length > 0 && (
            <tr>
              <td
                colSpan={6}
                style={{
                  padding: '20px 8px 6px',
                  fontSize: '11px',
                  color: 'var(--admin-text-dim)',
                  borderBottom: '1px solid var(--admin-border)',
                }}
              >
                TEST VERİSİ ({test.length})
              </td>
            </tr>
          )}

          {test.map((u) => (
            <UserRow
              key={u.id}
              user={u}
              isTest
              social={socialMap.get(u.id)}
              platforms={connMap.get(u.id) ?? []}
              exportCount={jobCount.get(u.id) ?? 0}
            />
          ))}
        </tbody>
      </table>
    </div>
  )
}

type AdminUser = {
  id: string
  email?: string
  created_at?: string
  user_metadata?: Record<string, unknown>
}

function UserRow({
  user,
  isTest,
  social,
  platforms,
  exportCount,
}: {
  user: AdminUser
  isTest: boolean
  social?: { username: string; discoverable: boolean; deletedAt: string | null }
  platforms: string[]
  exportCount: number
}) {
  const role = user.user_metadata?.role as string | undefined
  const deleted = Boolean(social?.deletedAt)

  return (
    <tr style={{ borderBottom: '1px solid var(--admin-border)', opacity: isTest || deleted ? 0.55 : 1 }}>
      <td style={{ padding: '10px 8px' }}>
        <Link
          href={`/admin/users/${user.id}`}
          style={{
            color: 'var(--admin-accent)',
            textDecoration: deleted ? 'line-through' : 'none',
          }}
        >
          {user.email ?? '—'}
        </Link>
        {isTest && (
          <span style={{ marginLeft: '6px', fontSize: '10px', color: 'var(--admin-accent)' }}>TEST</span>
        )}
        {deleted && (
          <span style={{ marginLeft: '6px', fontSize: '10px', color: 'var(--admin-err)' }}>SİLİNMİŞ</span>
        )}
      </td>
      <td style={{ padding: '10px 8px', fontSize: '12px' }}>
        {social ? (
          <span style={{ color: social.discoverable ? 'var(--admin-text)' : 'var(--admin-text-dim)' }}>
            @{social.username}
            {!social.discoverable && ' (gizli)'}
          </span>
        ) : (
          <span style={{ color: 'var(--admin-text-dim)' }}>—</span>
        )}
      </td>
      <td style={{ padding: '10px 8px', color: role === 'admin' ? 'var(--admin-err)' : 'var(--admin-text-dim)' }}>
        {role ?? 'user'}
      </td>
      <td style={{ padding: '10px 8px', fontFamily: 'monospace', fontSize: '12px' }}>
        {platforms.join(', ') || '—'}
      </td>
      <td style={{ padding: '10px 8px' }}>{exportCount}</td>
      <td style={{ padding: '10px 8px', color: 'var(--admin-text-dim)', fontSize: '12px' }}>
        {user.created_at ? new Date(user.created_at).toLocaleDateString('tr-TR') : '—'}
      </td>
    </tr>
  )
}
