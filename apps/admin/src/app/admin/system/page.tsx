import { createServiceClient } from '@/lib/supabase/server'
import { getAdminStats } from '@/lib/admin/stats'
import { CooldownDeleteButton } from './cooldown-delete-button'

export const dynamic = 'force-dynamic'

export default async function AdminSystemPage() {
  const client = await createServiceClient()
  const stats = await getAdminStats(client)

  const enrichmentPct = stats.tracks.total > 0
    ? Math.round((stats.tracks.withGenres / stats.tracks.total) * 100)
    : 0

  return (
    <div style={{ maxWidth: '800px' }}>
      <h1 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '24px' }}>Sistem</h1>

      {/* API Cooldowns */}
      <section style={{ marginBottom: '36px' }}>
        <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', marginBottom: '12px' }}>API Kotaları</h2>
        {stats.cooldowns.length === 0 ? (
          <div style={{ color: 'var(--admin-ok)', fontSize: '13px' }}>Aktif kota yok — tüm provider&apos;lar serbest.</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
                {['Provider', 'Açılma', 'Neden', ''].map((h) => (
                  <th key={h} style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {stats.cooldowns.map((c) => {
                const expired = new Date(c.blocked_until) < new Date()
                return (
                  <tr key={c.provider} style={{ borderBottom: '1px solid var(--admin-border)', opacity: expired ? 0.4 : 1 }}>
                    <td style={{ padding: '8px', fontFamily: 'monospace' }}>{c.provider}</td>
                    <td style={{ padding: '8px' }}>{new Date(c.blocked_until).toLocaleString('tr-TR')}</td>
                    <td style={{ padding: '8px', color: 'var(--admin-text-dim)' }}>{c.reason}</td>
                    <td style={{ padding: '8px' }}>
                      <CooldownDeleteButton provider={c.provider} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </section>

      {/* Enrichment istatistikleri */}
      <section style={{ marginBottom: '36px' }}>
        <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', marginBottom: '12px' }}>Enrichment</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '12px' }}>
          {([
            ['Toplam', stats.tracks.total],
            ['Genre var', stats.tracks.withGenres],
            ['Bekliyor', stats.tracks.pending],
            ['Başarısız', stats.tracks.failedAt],
          ] as [string, number][]).map(([label, val]) => (
            <div key={label} style={{ border: '1px solid var(--admin-border)', borderRadius: '4px', padding: '10px 12px', backgroundColor: 'var(--admin-surface)' }}>
              <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)', marginBottom: '4px' }}>{label}</div>
              <div style={{ fontVariantNumeric: 'tabular-nums' }}>{val.toLocaleString('tr-TR')}</div>
            </div>
          ))}
        </div>
        <div style={{ height: '4px', backgroundColor: 'var(--admin-border)', borderRadius: '2px' }}>
          <div style={{ height: '100%', width: `${enrichmentPct}%`, backgroundColor: 'var(--admin-accent)', borderRadius: '2px' }} />
        </div>
        <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)', marginTop: '6px' }}>%{enrichmentPct} tamamlandı</div>
        {stats.lastEnrichmentRun && (
          <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)', marginTop: '4px' }}>
            Son enrichment: {stats.lastEnrichmentRun.outcome} — {new Date(stats.lastEnrichmentRun.created_at).toLocaleString('tr-TR')}
          </div>
        )}
      </section>

      {/* Railway kısayolları */}
      <section>
        <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', marginBottom: '12px' }}>Railway</h2>
        <div style={{ fontSize: '13px', color: 'var(--admin-text-dim)' }}>
          Railway dashboard:{' '}
          <a
            href="https://railway.app/dashboard"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: 'var(--admin-accent)' }}
          >
            railway.app/dashboard ↗
          </a>
        </div>
      </section>
    </div>
  )
}
