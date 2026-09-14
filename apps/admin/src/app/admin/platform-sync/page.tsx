import { createServiceClient } from '@/lib/supabase/server'
import { getAdminStats } from '@/lib/admin/stats'

export const dynamic = 'force-dynamic'

const CRON_LABELS: Record<string, string> = {
  spotifyRecentlyPlayed: 'Spotify — Recently Played Stream',
  playlistRefresh: 'Spotify — Playlist Refresh / Sync',
}

const OUTCOME_LABELS: Record<string, string> = {
  success: 'Success',
  blocked: 'Blocked',
  empty: 'No new data',
  error: 'Error',
}

const OUTCOME_COLOR: Record<string, string> = {
  success: 'var(--admin-ok)',
  blocked: 'var(--admin-text-dim)',
  empty: 'var(--admin-text-dim)',
  error: 'var(--admin-err, #e5484d)',
}

const PLATFORM_LABELS: Record<string, string> = {
  spotify: 'Spotify',
  apple_music: 'Apple Music',
  yt_music: 'YouTube Music',
}

export default async function AdminPlatformSyncPage() {
  const client = await createServiceClient()
  const stats = await getAdminStats(client)

  const connectionsByPlatform = stats.platformConnections.reduce<Record<string, { total: number; active: number }>>(
    (acc, conn) => {
      const bucket = acc[conn.platform] ?? { total: 0, active: 0 }
      bucket.total += 1
      if (conn.is_active) bucket.active += 1
      acc[conn.platform] = bucket
      return acc
    },
    {},
  )

  return (
    <div style={{ maxWidth: '900px' }}>
      <h1 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>Platform synchronization</h1>
      <p style={{ fontSize: '13px', color: 'var(--admin-text-dim)', marginBottom: '24px' }}>
        Live state of Spotify listening history streaming, token lifecycle, playlist synchronization, and connected accounts.
      </p>

      {/* Platform bağlantıları */}
      <section style={{ marginBottom: '36px' }}>
        <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', marginBottom: '12px' }}>
          Connected platform accounts (DB)
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '12px' }}>
          {Object.entries(PLATFORM_LABELS).map(([platform, label]) => {
            const bucket = connectionsByPlatform[platform] ?? { total: 0, active: 0 }
            return (
              <div
                key={platform}
                style={{
                  border: '1px solid var(--admin-border)',
                  borderRadius: '6px',
                  padding: '14px 16px',
                  backgroundColor: 'var(--admin-surface)',
                }}
              >
                <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {label}
                </div>
                <div style={{ fontSize: '20px', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                  {bucket.active} <span style={{ fontSize: '12px', fontWeight: 400, color: 'var(--admin-text-dim)' }}>active</span> / {bucket.total} <span style={{ fontSize: '12px', fontWeight: 400, color: 'var(--admin-text-dim)' }}>total</span>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Cron durumları */}
      <section style={{ marginBottom: '36px' }}>
        <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', marginBottom: '12px' }}>
          Core sync pipeline status
        </h2>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
              {['Sync Pipeline', 'Status', 'Last Run'].map((h) => (
                <th key={h} style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(Object.entries(CRON_LABELS) as Array<[keyof typeof stats.platformSyncRuns, string]>).map(
              ([key, label]) => {
                const run = stats.platformSyncRuns[key]
                return (
                  <tr key={key} style={{ borderBottom: '1px solid var(--admin-border)' }}>
                    <td style={{ padding: '8px', fontWeight: 500 }}>{label}</td>
                    <td style={{ padding: '8px' }}>
                      {run ? (
                        <span style={{ color: OUTCOME_COLOR[run.outcome] ?? 'var(--admin-text)', fontWeight: 600 }}>
                          {OUTCOME_LABELS[run.outcome] ?? run.outcome}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--admin-text-dim)' }}>Never ran</span>
                      )}
                    </td>
                    <td style={{ padding: '8px', color: 'var(--admin-text-dim)' }}>
                      {run ? new Date(run.created_at).toLocaleString('en-US') : '—'}
                    </td>
                  </tr>
                )
              },
            )}
          </tbody>
        </table>
      </section>

      {/* TÜM cron türleri — plan 00 admin görünürlüğü v2 */}
      <section style={{ marginBottom: '36px' }}>
        <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', marginBottom: '4px' }}>
          All recorded background jobs ({stats.cronDurumlari.length})
        </h2>
        <p style={{ fontSize: '12px', color: 'var(--admin-text-dim)', marginBottom: '12px' }}>
          Real pipeline execution history from <code>pipeline_runs</code> in the last 14 days. Sorted from newest to oldest.
        </p>
        {stats.cronDurumlari.length === 0 ? (
          <div style={{ color: 'var(--admin-text-dim)', fontSize: '13px', padding: '16px', backgroundColor: 'var(--admin-surface)', borderRadius: '6px' }}>
            No background job executions recorded in the last 14 days.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
                {['Job Type', 'Outcome', 'Last Run', 'Last Error'].map((h) => (
                  <th key={h} style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {stats.cronDurumlari.map((c) => (
                <tr key={c.runType} style={{ borderBottom: '1px solid var(--admin-border)' }}>
                  <td style={{ padding: '8px', fontFamily: 'monospace', fontWeight: 500 }}>
                    {c.runType}
                  </td>
                  <td style={{ padding: '8px' }}>
                    <span style={{ color: OUTCOME_COLOR[c.outcome] ?? 'var(--admin-text)', fontWeight: 600 }}>
                      {OUTCOME_LABELS[c.outcome] ?? c.outcome}
                    </span>
                  </td>
                  <td style={{ padding: '8px', color: 'var(--admin-text-dim)' }}>
                    {new Date(c.createdAt).toLocaleString('en-US')}
                    {' · '}
                    {c.saatOnce < 1
                      ? '<1h ago'
                      : c.saatOnce < 48
                        ? `${Math.round(c.saatOnce)}h ago`
                        : `${Math.round(c.saatOnce / 24)}d ago`}
                  </td>
                  <td
                    style={{
                      padding: '8px',
                      color: c.sonHata ? 'var(--admin-err, #f87171)' : 'var(--admin-text-dim)',
                      maxWidth: '280px',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {c.sonHata ?? '—'}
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
