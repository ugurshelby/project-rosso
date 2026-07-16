import { createServiceClient } from '@/lib/supabase/server'
import { getAdminStats } from '@/lib/admin/stats'
import { getSpotifyAllowlist } from '@/lib/admin/spotify-allowlist'
import { SpotifyAccessTable } from './spotify-access-table'

export const dynamic = 'force-dynamic'

function StatCard({ label, value, dim }: { label: string; value: string | number; dim?: string }) {
  return (
    <div
      style={{
        border: '1px solid var(--admin-border)',
        borderRadius: '6px',
        padding: '16px 20px',
        backgroundColor: 'var(--admin-surface)',
      }}
    >
      <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>
        {label}
      </div>
      <div style={{ fontSize: '24px', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
        {value}
      </div>
      {dim && (
        <div style={{ fontSize: '12px', color: 'var(--admin-text-dim)', marginTop: '4px' }}>
          {dim}
        </div>
      )}
    </div>
  )
}

export default async function AdminDashboardPage() {
  const client = await createServiceClient()
  const [stats, spotify] = await Promise.all([
    getAdminStats(client),
    getSpotifyAllowlist(client),
  ])

  const enrichmentPct = stats.tracks.total > 0
    ? Math.round((stats.tracks.withGenres / stats.tracks.total) * 100)
    : 0

  const activeCooldowns = stats.cooldowns.filter((c) => c.active).length

  return (
    <div style={{ maxWidth: '900px' }}>
      <h1 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '24px' }}>Sistem Göstergesi</h1>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '12px', marginBottom: '32px' }}>
        <StatCard label="Kullanıcılar" value={stats.users.total} dim={`+${stats.users.todayCount} bugün`} />
        <StatCard label="Dinleme olayları" value={stats.playEvents.total.toLocaleString('tr-TR')} />
        <StatCard label="Parçalar" value={stats.tracks.total.toLocaleString('tr-TR')} />
        <StatCard label="Tür tamamlanma" value={`${enrichmentPct}%`} dim={`${stats.tracks.withGenres.toLocaleString('tr-TR')} / ${stats.tracks.total.toLocaleString('tr-TR')}`} />
        <StatCard label="İçe aktarma (toplam)" value={stats.exports.total} dim={`${stats.exports.failed} hatalı`} />
        <StatCard label="Kuyruk" value={stats.exports.queued} dim={`${stats.exports.processing} işlemde`} />
      </div>

      <div style={{ marginBottom: '32px' }}>
        <div style={{ fontSize: '12px', color: 'var(--admin-text-dim)', marginBottom: '6px' }}>
          Genre zenginleştirme — {enrichmentPct}% ({stats.tracks.pending} bekliyor, {stats.tracks.failedAt} başarısız)
        </div>
        <div style={{ height: '4px', backgroundColor: 'var(--admin-border)', borderRadius: '2px' }}>
          <div style={{ height: '100%', width: `${enrichmentPct}%`, backgroundColor: 'var(--admin-accent)', borderRadius: '2px' }} />
        </div>
      </div>

      {/* FAZ 6 — Spotify Dev Mode kabul kuyruğu. Tavan 5 kullanıcı, ekleme elle. */}
      <section style={{ marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginBottom: '12px' }}>
          <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', margin: 0 }}>
            Spotify Erişimi
          </h2>
          <span
            style={{
              fontSize: '13px',
              fontWeight: 600,
              fontVariantNumeric: 'tabular-nums',
              color: spotify.capacity.full ? '#ef4444' : 'var(--admin-accent)',
            }}
          >
            {spotify.capacity.used}/{spotify.capacity.limit} dolu
          </span>
          {spotify.capacity.pending > 0 && (
            <span style={{ fontSize: '12px', color: 'var(--admin-text-dim)' }}>
              {spotify.capacity.pending} bekliyor
            </span>
          )}
        </div>

        {spotify.capacity.full && (
          <div style={{ fontSize: '12px', color: '#ef4444', marginBottom: '10px' }}>
            Dev Mode kontenjanı doldu. Yeni kullanıcı eklemek için ya birini
            çıkarmalısın ya da Extended Access başvurusu yapmalısın.
          </div>
        )}

        <SpotifyAccessTable rows={spotify.rows} capacityFull={spotify.capacity.full} />
      </section>

      <section style={{ marginBottom: '32px' }}>
        <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', marginBottom: '12px' }}>Worker Nabzı</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          {[
            { label: 'Son içe aktarma', run: stats.lastExportRun },
            { label: 'Son zenginleştirme', run: stats.lastEnrichmentRun },
          ].map(({ label, run }) => (
            <div key={label} style={{ border: '1px solid var(--admin-border)', borderRadius: '6px', padding: '12px 16px', backgroundColor: 'var(--admin-surface)' }}>
              <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)', marginBottom: '6px' }}>{label}</div>
              {run ? (
                <>
                  <div style={{ fontWeight: 500 }}>
                    {run.outcome === 'success' ? 'Başarılı' : run.outcome === 'error' ? 'Hata' : run.outcome}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)', marginTop: '4px' }}>
                    {new Date(run.created_at).toLocaleString('tr-TR')}
                  </div>
                </>
              ) : (
                <div style={{ color: 'var(--admin-text-dim)' }}>—</div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Aktif/geçmiş ayrımı şart: bu tablo bir kez "deezer cezalı, iş durdu"
          yanlış teşhisine yol açtı — ceza bitmişti (Aşama D / D4). */}
      {stats.cooldowns.length > 0 && (
        <section style={{ marginBottom: '32px' }}>
          <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', marginBottom: '4px' }}>
            API Kotaları
          </h2>
          <div style={{ fontSize: '12px', color: 'var(--admin-text-dim)', marginBottom: '12px' }}>
            {activeCooldowns === 0
              ? 'Şu an bloklu sağlayıcı yok.'
              : `${activeCooldowns} sağlayıcı şu an bloklu.`}
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
                <th style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>Sağlayıcı</th>
                <th style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>Durum</th>
                <th style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>Açılma</th>
                <th style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>429 sayısı</th>
                <th style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>Neden</th>
              </tr>
            </thead>
            <tbody>
              {stats.cooldowns.map((c) => (
                <tr
                  key={c.provider}
                  style={{ borderBottom: '1px solid var(--admin-border)', opacity: c.active ? 1 : 0.5 }}
                >
                  <td style={{ padding: '8px', fontFamily: 'monospace' }}>{c.provider}</td>
                  <td style={{ padding: '8px', color: c.active ? '#ef4444' : 'var(--admin-text-dim)' }}>
                    {c.active ? 'Bloklu' : 'Geçmiş'}
                  </td>
                  <td style={{ padding: '8px', color: c.active ? 'var(--admin-text)' : 'var(--admin-text-dim)' }}>
                    {new Date(c.blocked_until).toLocaleString('tr-TR')}
                  </td>
                  <td
                    style={{
                      padding: '8px',
                      fontVariantNumeric: 'tabular-nums',
                      color: c.hit_count > 100 ? '#f59e0b' : 'var(--admin-text-dim)',
                    }}
                    title={
                      c.hit_count > 100
                        ? 'Yüksek: istek hızımız sağlayıcının toleransının üstünde olabilir.'
                        : undefined
                    }
                  >
                    {c.hit_count.toLocaleString('tr-TR')}
                  </td>
                  <td style={{ padding: '8px', color: 'var(--admin-text-dim)' }}>{c.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  )
}
