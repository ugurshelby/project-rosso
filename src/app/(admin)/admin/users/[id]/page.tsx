import { notFound } from 'next/navigation'
import { createServiceClient } from '@/lib/supabase/server'

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const client = await createServiceClient()

  const { data: userData } = await client.auth.admin.getUserById(id)
  if (!userData?.user) notFound()
  const user = userData.user

  const [connRes, jobRes, peRes] = await Promise.all([
    client.from('platform_connections').select('platform, is_active, token_expires').eq('user_id', id),
    client.from('export_jobs').select('id, status, file_name, error_count, created_at').eq('user_id', id).order('created_at', { ascending: false }),
    client.from('play_events').select('id', { count: 'exact', head: true }).eq('user_id', id),
  ])

  const connections = connRes.data ?? []
  const jobs = jobRes.data ?? []
  const playEventCount = peRes.count ?? 0

  return (
    <div style={{ maxWidth: '700px' }}>
      <h1 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>{user.email}</h1>
      <div style={{ fontSize: '12px', color: 'var(--admin-text-dim)', marginBottom: '32px', fontFamily: 'monospace' }}>{user.id}</div>

      <section style={{ marginBottom: '28px' }}>
        <h2 style={{ fontSize: '13px', color: 'var(--admin-text-dim)', marginBottom: '10px' }}>Meta</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '13px' }}>
          {[
            ['Kayıt', user.created_at ? new Date(user.created_at).toLocaleString('tr-TR') : '—'],
            ['Son giriş', user.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleString('tr-TR') : '—'],
            ['Rol', (user.user_metadata as Record<string, unknown>)?.role as string ?? 'user'],
            ['Play Events', playEventCount.toLocaleString('tr-TR')],
          ].map(([k, v]) => (
            <div key={k} style={{ border: '1px solid var(--admin-border)', borderRadius: '4px', padding: '10px 12px', backgroundColor: 'var(--admin-surface)' }}>
              <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)', marginBottom: '4px' }}>{k}</div>
              <div>{v}</div>
            </div>
          ))}
        </div>
      </section>

      <section style={{ marginBottom: '28px' }}>
        <h2 style={{ fontSize: '13px', color: 'var(--admin-text-dim)', marginBottom: '10px' }}>Platform Bağlantıları</h2>
        {connections.length === 0 ? (
          <div style={{ color: 'var(--admin-text-dim)', fontSize: '13px' }}>Bağlantı yok</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
                {['Platform', 'Aktif', 'Token son kullanma'].map((h) => (
                  <th key={h} style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {connections.map((c) => (
                <tr key={c.platform as string} style={{ borderBottom: '1px solid var(--admin-border)' }}>
                  <td style={{ padding: '8px', fontFamily: 'monospace' }}>{c.platform as string}</td>
                  <td style={{ padding: '8px' }}>{c.is_active ? 'Evet' : 'Hayır'}</td>
                  <td style={{ padding: '8px', color: 'var(--admin-text-dim)' }}>
                    {c.token_expires ? new Date(c.token_expires as string).toLocaleString('tr-TR') : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section>
        <h2 style={{ fontSize: '13px', color: 'var(--admin-text-dim)', marginBottom: '10px' }}>Export Geçmişi ({jobs.length})</h2>
        {jobs.length === 0 ? (
          <div style={{ color: 'var(--admin-text-dim)', fontSize: '13px' }}>Export yok</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
                {['Durum', 'Dosya', 'Hata', 'Tarih'].map((h) => (
                  <th key={h} style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {jobs.map((j) => (
                <tr key={j.id as string} style={{ borderBottom: '1px solid var(--admin-border)' }}>
                  <td style={{ padding: '8px' }}>{j.status as string}</td>
                  <td style={{ padding: '8px', color: 'var(--admin-text-dim)', fontSize: '12px' }}>{j.file_name as string ?? '—'}</td>
                  <td style={{ padding: '8px' }}>{j.error_count as number ?? 0}</td>
                  <td style={{ padding: '8px', color: 'var(--admin-text-dim)', fontSize: '12px' }}>
                    {new Date(j.created_at as string).toLocaleString('tr-TR')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  )
}
