import { createServiceClient } from '@/lib/supabase/server'
import { getAdminStats } from '@/lib/admin/stats'
import { getSpotifyAllowlist } from '@/lib/admin/spotify-allowlist'
import {
  STATUS_COLOR,
  STATUS_LABEL,
  cooldownStatus,
  cronStatus,
  exportJobsStatus,
  genreCompletionStatus,
  genreFailureStatus,
  type StatusResult,
} from '@/lib/admin/thresholds'
import {
  WORKER_STATE_COLOR,
  WORKER_STATE_LABEL,
  getWorkerHealth,
} from '@/lib/admin/worker-health'
import { SpotifyAccessTable } from './spotify-access-table'

export const dynamic = 'force-dynamic'

/**
 * D5 (2026-07-20) — StatCard artık DURUM taşıyor.
 * Sayı tek başına "iyi mi kötü mü" söylemiyordu; her seferinde kafadan
 * yorumlanıyordu. Artık sol şerit + rozet + neden metni var.
 *
 * `status` verilmezse kart nötr kalır (yorumlanacak bir eşiği olmayan
 * metrikler için — kullanıcı sayısı gibi). Nötr ≠ iyi.
 */
function StatCard({
  label,
  value,
  dim,
  status,
}: {
  label: string
  value: string | number
  dim?: string
  status?: StatusResult
}) {
  const color = status ? STATUS_COLOR[status.level] : 'var(--admin-border)'
  return (
    <div
      style={{
        border: '1px solid var(--admin-border)',
        borderLeft: `3px solid ${color}`,
        borderRadius: '6px',
        padding: '16px 20px',
        backgroundColor: 'var(--admin-surface)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '8px' }}>
        <span style={{ fontSize: '11px', color: 'var(--admin-text-dim)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          {label}
        </span>
        {status && (
          <span
            style={{
              fontSize: '9px',
              fontWeight: 700,
              letterSpacing: '0.08em',
              color,
              border: `1px solid ${color}`,
              borderRadius: '2px',
              padding: '1px 5px',
              whiteSpace: 'nowrap',
            }}
          >
            {STATUS_LABEL[status.level]}
          </span>
        )}
      </div>
      <div style={{ fontSize: '24px', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
        {value}
      </div>
      {dim && (
        <div style={{ fontSize: '12px', color: 'var(--admin-text-dim)', marginTop: '4px' }}>
          {dim}
        </div>
      )}
      {/* Işığın NEDENİ — ışık tek başına yeni bir yalan olmasın (D1-D4 dersi) */}
      {status && (
        <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)', marginTop: '6px', lineHeight: 1.4 }}>
          {status.reason}
        </div>
      )}
    </div>
  )
}

export default async function AdminDashboardPage() {
  const client = await createServiceClient()
  const [stats, spotify, workerHealth] = await Promise.all([
    getAdminStats(client),
    getSpotifyAllowlist(client),
    getWorkerHealth(),
  ])

  const enrichmentPct = stats.tracks.total > 0
    ? Math.round((stats.tracks.withGenres / stats.tracks.total) * 100)
    : 0

  const activeCooldowns = stats.cooldowns.filter((c) => c.active).length

  // D5 — eşik/durum hesapları (docs: archive/planlar/04-admin-esik-alarm-ve-railway-veri.md)
  const genreStatus = genreCompletionStatus(stats.tracks.total > 0 ? enrichmentPct : null)
  const failureStatus = genreFailureStatus(stats.tracks.failedAt, stats.tracks.total)
  const exportStatus = exportJobsStatus(stats.exports)
  const coolStatus = cooldownStatus(stats.cooldowns)

  // Cron sağlığı — en kritik ölçüt. Beklenen tur aralıkları:
  // export/enrichment sürekli (2s), recently-played saatlik (3s), nightly gecelik (30s).
  const cronChecks: Array<{ label: string; status: StatusResult }> = [
    { label: 'Zenginleştirme', status: cronStatus(stats.lastEnrichmentRun, { maxAgeHours: 2, label: 'Zenginleştirme' }) },
    { label: 'Export', status: cronStatus(stats.lastExportRun, { maxAgeHours: 2, label: 'Export' }) },
    { label: 'Spotify canlı takip', status: cronStatus(stats.platformSyncRuns.spotifyRecentlyPlayed, { maxAgeHours: 3, label: 'Spotify canlı takip' }) },
    { label: 'Playlist yenileme', status: cronStatus(stats.platformSyncRuns.playlistRefresh, { maxAgeHours: 26, label: 'Playlist yenileme' }) },
    { label: 'Gece senkronu', status: cronStatus(stats.platformSyncRuns.nightlySync, { maxAgeHours: 30, label: 'Gece senkronu' }) },
  ]
  const worstCron = cronChecks.reduce<StatusResult['level']>((worst, c) => {
    const rank = { critical: 3, warn: 2, unknown: 1, ok: 0 } as const
    return rank[c.status.level] > rank[worst] ? c.status.level : worst
  }, 'ok')

  return (
    <div style={{ maxWidth: '900px' }}>
      <h1 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '24px' }}>Sistem Göstergesi</h1>

      {/* ── D6: Worker canlı durumu. En üstte, çünkü worker düştüyse aşağıdaki
          tüm sayılar bayat demektir — önce bunu bilmeli. ── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '12px 16px',
          marginBottom: '24px',
          borderLeft: `3px solid ${WORKER_STATE_COLOR[workerHealth.state]}`,
          backgroundColor: 'var(--admin-surface)',
          borderRadius: '6px',
        }}
      >
        <span
          style={{
            fontSize: '9px',
            fontWeight: 700,
            letterSpacing: '0.08em',
            color: WORKER_STATE_COLOR[workerHealth.state],
            border: `1px solid ${WORKER_STATE_COLOR[workerHealth.state]}`,
            borderRadius: '2px',
            padding: '2px 6px',
            whiteSpace: 'nowrap',
          }}
        >
          {WORKER_STATE_LABEL[workerHealth.state]}
        </span>
        <span style={{ fontSize: '13px', fontWeight: 600 }}>Worker</span>
        <span style={{ fontSize: '12px', color: 'var(--admin-text-dim)' }}>
          {workerHealth.reason}
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '12px', marginBottom: '32px' }}>
        <StatCard label="Kullanıcılar" value={stats.users.total} dim={`+${stats.users.todayCount} bugün`} />
        <StatCard label="Dinleme olayları" value={stats.playEvents.total.toLocaleString('tr-TR')} />
        <StatCard label="Parçalar" value={stats.tracks.total.toLocaleString('tr-TR')} />
        <StatCard
          label="Tür tamamlanma"
          value={`${enrichmentPct}%`}
          dim={`${stats.tracks.withGenres.toLocaleString('tr-TR')} / ${stats.tracks.total.toLocaleString('tr-TR')}`}
          status={genreStatus}
        />
        <StatCard
          label="Tür başarısız"
          value={stats.tracks.failedAt.toLocaleString('tr-TR')}
          status={failureStatus}
        />
        <StatCard
          label="İçe aktarma (toplam)"
          value={stats.exports.total}
          dim={`${stats.exports.failed} hatalı`}
          status={exportStatus}
        />
        <StatCard
          label="Kuyruk"
          value={stats.exports.queued}
          dim={`${stats.exports.processing} işlemde`}
        />
        <StatCard
          label="API cezaları"
          value={activeCooldowns}
          dim={`${stats.cooldowns.length} kayıt`}
          status={coolStatus}
        />
      </div>

      {/* ── D5: Cron sağlığı — sessizce duran cron bu projede defalarca veri
          kaybına yol açtı (2026-07-17 recap+taste). "Hiç çalışmamış" = KRİTİK,
          "sorun yok" değil. ── */}
      <section style={{ marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginBottom: '12px' }}>
          <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', margin: 0 }}>Cron Sağlığı</h2>
          <span
            style={{
              fontSize: '9px',
              fontWeight: 700,
              letterSpacing: '0.08em',
              color: STATUS_COLOR[worstCron],
              border: `1px solid ${STATUS_COLOR[worstCron]}`,
              borderRadius: '2px',
              padding: '1px 5px',
            }}
          >
            {STATUS_LABEL[worstCron]}
          </span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {cronChecks.map((c) => (
            <div
              key={c.label}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                fontSize: '12px',
                padding: '8px 12px',
                borderLeft: `3px solid ${STATUS_COLOR[c.status.level]}`,
                backgroundColor: 'var(--admin-surface)',
                borderRadius: '4px',
              }}
            >
              <span style={{ minWidth: '150px', fontWeight: 600 }}>{c.label}</span>
              <span style={{ color: 'var(--admin-text-dim)' }}>{c.status.reason}</span>
            </div>
          ))}
        </div>
      </section>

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
