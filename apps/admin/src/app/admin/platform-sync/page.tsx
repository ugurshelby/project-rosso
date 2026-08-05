import { createServiceClient } from '@/lib/supabase/server'
import { getAdminStats } from '@/lib/admin/stats'

export const dynamic = 'force-dynamic'

const CRON_LABELS: Record<string, string> = {
  spotifyRecentlyPlayed: 'Spotify — Son Dinlenenler',
  playlistRefresh: 'Spotify — Playlist Tazeleme',
  nightlySync: 'Gece eşitlemesi (A→B kopyalama)',
  ytmusicLiked: 'YT Music — Beğenilen Videolar',
  ytmusicHistory: 'YT Music — Dinleme Geçmişi',
}

const OUTCOME_LABELS: Record<string, string> = {
  success: 'Başarılı',
  blocked: 'Engelli',
  empty: 'Veri yok',
  error: 'Hata',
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
      <h1 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>Platform Senkronizasyonu</h1>
      <p style={{ fontSize: '13px', color: 'var(--admin-text-dim)', marginBottom: '24px' }}>
        Spotify recently-played, playlist tazeleme/CRUD, nightly_sync ve YT Music
        cron&apos;larının canlı durumu. Hiçbir cron henüz Railway&apos;e kurulmadıysa
        aşağıdaki tüm satırlar &quot;Hiç çalışmadı&quot; gösterir.
      </p>

      {/* Cron durumları */}
      <section style={{ marginBottom: '36px' }}>
        <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', marginBottom: '12px' }}>
          Cron Durumları (son çalışma)
        </h2>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
              {['Cron', 'Durum', 'Son Çalışma'].map((h) => (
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
                        <span style={{ color: 'var(--admin-text-dim)' }}>Hiç çalışmadı</span>
                      )}
                    </td>
                    <td style={{ padding: '8px', color: 'var(--admin-text-dim)' }}>
                      {run ? new Date(run.created_at).toLocaleString('tr-TR') : '—'}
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
          Tüm Cron Türleri ({stats.cronDurumlari.length})
        </h2>
        <p style={{ fontSize: '12px', color: 'var(--admin-text-dim)', marginBottom: '12px' }}>
          Son 14 günde koşan her tür. Taze olan üstte. &quot;Son hata&quot; dolu ise
          o tür arada patlıyor demektir — son turu başarılı olsa bile.
        </p>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
              {['Cron', 'Durum', 'Son Çalışma', 'Son Hata'].map((h) => (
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
                  {new Date(c.createdAt).toLocaleString('tr-TR')}
                  {' · '}
                  {c.saatOnce < 1
                    ? '<1 sa'
                    : c.saatOnce < 48
                      ? `${Math.round(c.saatOnce)} sa önce`
                      : `${Math.round(c.saatOnce / 24)} gün önce`}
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
          Platform Bağlantıları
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

      {/* Sync rules (playlist otomatik senkron kuralları) */}
      <section style={{ marginBottom: '36px' }}>
        <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', marginBottom: '12px' }}>
          Otomatik Senkron Kuralları (sync_rules)
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
          <div style={{ border: '1px solid var(--admin-border)', borderRadius: '4px', padding: '10px 12px', backgroundColor: 'var(--admin-surface)' }}>
            <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)', marginBottom: '4px' }}>Toplam kural</div>
            <div style={{ fontVariantNumeric: 'tabular-nums' }}>{stats.syncRules.total}</div>
          </div>
          <div style={{ border: '1px solid var(--admin-border)', borderRadius: '4px', padding: '10px 12px', backgroundColor: 'var(--admin-surface)' }}>
            <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)', marginBottom: '4px' }}>Aktif kural</div>
            <div style={{ fontVariantNumeric: 'tabular-nums' }}>{stats.syncRules.enabled}</div>
          </div>
        </div>
        {stats.syncRules.total === 0 && (
          <div style={{ fontSize: '12px', color: 'var(--admin-text-dim)', marginTop: '8px' }}>
            Hiç kural yok — nightly_sync cron&apos;u kurulsa bile şu an hiçbir şey işlemez (güvenli durum).
          </div>
        )}
      </section>

      {/* Railway kurulum hatırlatması */}
      <section>
        <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', marginBottom: '12px' }}>
          Railway Kurulumu (elle yapılacak)
        </h2>
        <div style={{ fontSize: '13px', color: 'var(--admin-text-dim)', lineHeight: 1.6 }}>
          8 worker servisinden 5&apos;i platform senkron cron&apos;u — henüz hiçbiri
          Railway&apos;e kurulmadı (bkz. <code>worker/RAILWAY.md</code>). Kurulum sırası
          plandaki risk değerlendirmesine göre önerilir: Spotify recently-played →
          playlist tazeleme → playlist CRUD (kod, ayrı cron yok) → YT Music beğeni →
          YT Music history → nightly_sync (en son, sync_rules boş olduğu sürece zararsız).
        </div>
      </section>
    </div>
  )
}
