import { createServiceClient } from '@/lib/supabase/server'
import { RetryButton } from './retry-button'

export const dynamic = 'force-dynamic'

export default async function AdminJobsPage() {
  const client = await createServiceClient()

  const [jobsRes, runsRes, usersRes] = await Promise.all([
    client
      .from('export_jobs')
      .select('id, user_id, status, file_name, total_events, processed_events, error_count, created_at, pipeline_step')
      .order('created_at', { ascending: false })
      .limit(200),
    client
      .from('pipeline_runs')
      .select('id, run_type, outcome, stats, error, created_at')
      .order('created_at', { ascending: false })
      .limit(100),
    client.auth.admin.listUsers({ perPage: 500 }),
  ])

  const jobs = jobsRes.data ?? []
  const runs = runsRes.data ?? []
  const users = usersRes.data?.users ?? []
  const emailMap = new Map(users.map((u) => [u.id, u.email ?? u.id]))

  const STATUS_COLORS: Record<string, string> = {
    completed: 'var(--admin-ok)',
    failed: 'var(--admin-err)',
    processing: 'var(--admin-warn)',
    queued: 'var(--admin-text-dim)',
  }

  const STATUS_LABELS: Record<string, string> = {
    completed: 'Tamamlandı',
    failed: 'Başarısız',
    processing: 'İşleniyor',
    queued: 'Kuyrukta',
  }

  const OUTCOME_LABELS: Record<string, string> = {
    success: 'Başarılı',
    error: 'Hata',
    blocked: 'Engelli',
    empty: 'Veri yok',
  }

  return (
    <div style={{ maxWidth: '1000px' }}>
      <h1 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '24px' }}>İşler ve worker</h1>

      <section style={{ marginBottom: '40px' }}>
        <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', marginBottom: '12px' }}>
          İçe aktarma işleri ({jobs.length})
        </h2>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
          <thead>
            <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
              {['Kullanıcı', 'Durum', 'Dosya', 'Olaylar', 'Hata', 'Adım', 'Tarih', ''].map((h) => (
                <th key={h} style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {jobs.map((j) => {
              const canRetry = j.status === 'failed' || j.status === 'processing'
              return (
                <tr key={j.id as string} style={{ borderBottom: '1px solid var(--admin-border)' }}>
                  <td style={{ padding: '8px', maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {emailMap.get(j.user_id as string) ?? j.user_id as string}
                  </td>
                  <td style={{ padding: '8px', color: STATUS_COLORS[j.status as string] ?? 'inherit' }}>
                    {STATUS_LABELS[j.status as string] ?? j.status as string}
                  </td>
                  <td style={{ padding: '8px', color: 'var(--admin-text-dim)', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {j.file_name as string ?? '—'}
                  </td>
                  <td style={{ padding: '8px', fontVariantNumeric: 'tabular-nums' }}>
                    {j.processed_events as number ?? 0}/{j.total_events as number ?? '?'}
                  </td>
                  <td style={{ padding: '8px' }}>{j.error_count as number ?? 0}</td>
                  <td style={{ padding: '8px', color: 'var(--admin-text-dim)' }}>{j.pipeline_step as string ?? '—'}</td>
                  <td style={{ padding: '8px', color: 'var(--admin-text-dim)' }}>
                    {new Date(j.created_at as string).toLocaleString('tr-TR')}
                  </td>
                  <td style={{ padding: '8px' }}>
                    {canRetry && <RetryButton jobId={j.id as string} />}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>

      <section>
        <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', marginBottom: '12px' }}>
          Pipeline çalışmaları (son 100)
        </h2>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
          <thead>
            <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
              {['Tür', 'Sonuç', 'Stats', 'Hata', 'Tarih'].map((h) => (
                <th key={h} style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {runs.map((r) => {
              const stats = r.stats as Record<string, number> | null
              return (
                <tr key={r.id as string} style={{ borderBottom: '1px solid var(--admin-border)' }}>
                  <td style={{ padding: '8px', fontFamily: 'monospace' }}>{r.run_type as string}</td>
                  <td style={{ padding: '8px', color: r.outcome === 'success' ? 'var(--admin-ok)' : r.outcome === 'error' ? 'var(--admin-err)' : 'inherit' }}>
                    {OUTCOME_LABELS[r.outcome as string] ?? r.outcome as string}
                  </td>
                  <td style={{ padding: '8px', color: 'var(--admin-text-dim)', fontSize: '11px' }}>
                    {stats ? Object.entries(stats).map(([k, v]) => `${k}:${v}`).join(' ') : '—'}
                  </td>
                  <td style={{ padding: '8px', color: r.error ? 'var(--admin-err)' : 'var(--admin-text-dim)', fontSize: '11px', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {r.error as string ?? '—'}
                  </td>
                  <td style={{ padding: '8px', color: 'var(--admin-text-dim)' }}>
                    {new Date(r.created_at as string).toLocaleString('tr-TR')}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>
    </div>
  )
}
