import { createServiceClient } from '@/lib/supabase/server'
import { getAdminStats } from '@/lib/admin/stats'

export const dynamic = 'force-dynamic'

const CRON_LABELS: Record<string, string> = {
  spotifyRecentlyPlayed: 'Spotify — Recently played',
  playlistRefresh: 'Spotify — Playlist refresh',
  ytmusicLiked: 'YT Music — Liked videos',
  ytmusicHistory: 'YT Music — Listening history',
}

const OUTCOME_LABELS: Record<string, string> = {
  success: 'Success',
  blocked: 'Blocked',
  empty: 'No data',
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
  yt_music: 'YT Music',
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
      <h1 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>Platform sync</h1>
      <p style={{ fontSize: '13px', color: 'var(--admin-text-dim)', marginBottom: '24px' }}>
        Live status for Spotify recently-played, playlist refresh/CRUD, and YT Music
        crons. If none are set up on Railway yet, every row below shows
        &quot;Never ran&quot;.
      </p>

      {/* Cron durumları */}
      <section style={{ marginBottom: '36px' }}>
        <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', marginBottom: '12px' }}>
          Cron status (last run)
        </h2>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
              {['Cron', 'Status', 'Last run'].map((h) => (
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
                    <td style={{ padding: '8px' }}>{label}</td>
                    <td style={{ padding: '8px' }}>
                      {run ? (
                        <span style={{ color: OUTCOME_COLOR[run.outcome] ?? 'var(--admin-text)' }}>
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

      {/* TÜM cron türleri — plan 00 admin görünürlüğü v2.
          Yukarıdaki tablo SEÇKİ (5 platform senkronu); bu tablo tam envanter.
          ⚠ Neden gerekli: panel 7 tür izliyordu, canlıda 22 tür var (ölçüldü
          2026-08-06). Görünmeyenler arasında 7 paket cron'u, `recap_refresh`,
          `match_batch`, `account_purge` vardı — biri ölse iz kalmazdı. */}
      <section style={{ marginBottom: '36px' }}>
        <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', marginBottom: '4px' }}>
          All cron types ({stats.cronDurumlari.length})
        </h2>
        <p style={{ fontSize: '12px', color: 'var(--admin-text-dim)', marginBottom: '12px' }}>
          Every type that ran in the last 14 days. Freshest first. If &quot;Last error&quot; is
          filled, that type is failing in between — even if the last run succeeded.
        </p>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
              {['Cron', 'Status', 'Last run', 'Last error'].map((h) => (
                <th key={h} style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {stats.cronDurumlari.map((c) => (
              <tr key={c.runType} style={{ borderBottom: '1px solid var(--admin-border)' }}>
                <td style={{ padding: '8px', fontFamily: 'var(--font-geist-mono), monospace' }}>
                  {c.runType}
                </td>
                <td style={{ padding: '8px' }}>
                  <span style={{ color: OUTCOME_COLOR[c.outcome] ?? 'var(--admin-text)' }}>
                    {OUTCOME_LABELS[c.outcome] ?? c.outcome}
                  </span>
                </td>
                <td style={{ padding: '8px', color: 'var(--admin-text-dim)' }}>
                  {/* Bayatlık saat olarak da yazılır: "3 gün önce" demek yerine
                      sayıyı göstermek, beklenen tur aralığıyla karşılaştırmayı
                      kolaylaştırır. */}
                  {new Date(c.createdAt).toLocaleString('en-US')}
                  {' · '}
                  {c.saatOnce < 1
                    ? '<1 sa'
                    : c.saatOnce < 48
                      ? `${Math.round(c.saatOnce)}h ago`
                      : `${Math.round(c.saatOnce / 24)}d ago`}
                </td>
                <td
                  style={{
                    padding: '8px',
                    color: c.sonHata ? 'var(--admin-error, #f87171)' : 'var(--admin-text-dim)',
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
      </section>

      {/* Platform bağlantıları */}
      <section style={{ marginBottom: '36px' }}>
        <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', marginBottom: '12px' }}>
          Platform connections
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
          {(['spotify', 'apple_music', 'yt_music'] as const).map((platform) => {
            const bucket = connectionsByPlatform[platform] ?? { total: 0, active: 0 }
            return (
              <div
                key={platform}
                style={{
                  border: '1px solid var(--admin-border)',
                  borderRadius: '4px',
                  padding: '10px 12px',
                  backgroundColor: 'var(--admin-surface)',
                }}
              >
                <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)', marginBottom: '4px' }}>
                  {PLATFORM_LABELS[platform]}
                </div>
                <div style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {bucket.active} aktif / {bucket.total} toplam
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* 🗑 "Otomatik Senkron Kuralları (sync_rules)" bölümü + nightly_sync
          cron'u KALDIRILDI (2026-08-26) — Rosso saf Spotify olduğundan beri
          işlevsizdi (kaynak=hedef=aynı playlist, fark her zaman boş). Detay:
          worker/RAILWAY.md §6. Tablo duruyor, yalnız kod/UI kaldırıldı. */}

      {/* Railway kurulum hatırlatması */}
      <section>
        <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', marginBottom: '12px' }}>
          Railway setup (manual)
        </h2>
        <div style={{ fontSize: '13px', color: 'var(--admin-text-dim)', lineHeight: 1.6 }}>
          4 of 7 worker services are platform-sync crons — none of them
          are set up on Railway yet (see <code>worker/RAILWAY.md</code>). Suggested order
          from the plan&apos;s risk ranking: Spotify recently-played →
          playlist refresh → playlist CRUD (code, no separate cron) → YT Music likes →
          YT Music history.
        </div>
      </section>
    </div>
  )
}
