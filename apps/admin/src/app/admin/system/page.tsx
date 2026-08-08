import { createServiceClient } from '@/lib/supabase/server'
import { getAdminStats } from '@/lib/admin/stats'
import { getSystemLogsSummary } from '@/lib/admin/system-logs'
import { getImportCoverage, coverageVerdict } from '@/lib/admin/import-coverage'
import { CooldownDeleteButton } from './cooldown-delete-button'

/** "3 saat önce" — mutlak zaman yanında tazelik hissi. */
function since(iso: string): string {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (mins < 1) return 'az önce'
  if (mins < 60) return `${mins} dk önce`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours} sa önce`
  return `${Math.round(hours / 24)} gün önce`
}

export const dynamic = 'force-dynamic'

export default async function AdminSystemPage() {
  const client = await createServiceClient()
  const [stats, logs, coverage] = await Promise.all([
    getAdminStats(client),
    getSystemLogsSummary(client, { windowDays: 7 }),
    getImportCoverage(client),
  ])

  const enrichmentPct = stats.tracks.total > 0
    ? Math.round((stats.tracks.withGenres / stats.tracks.total) * 100)
    : 0

  return (
    <div style={{ maxWidth: '800px' }}>
      <h1 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '24px' }}>Sistem</h1>

      {/* ── Hata akışı (FAZ ADMIN-GÖRÜNÜRLÜK v1) ──
          EN ÜSTTE: panelin ilk gösterdiği şey arıza olmalı. Bu tablo 2026-08-02
          öncesinde HİÇ okunmuyordu; 331 kayıt birikmişti ve Yankı'nın 403'ü
          126 kez tekrarlamıştı — kimse görmedi. */}
      <section style={{ marginBottom: '36px' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginBottom: '12px' }}>
          <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)' }}>
            Hatalar (son {logs.windowDays} gün)
          </h2>
          {!logs.failed && logs.totalRows > 0 && (
            <span style={{ fontSize: '12px', fontFamily: 'monospace' }}>
              <span style={{ color: 'var(--admin-err)' }}>{logs.errorCount} hata</span>
              {logs.warnCount > 0 && (
                <span style={{ color: 'var(--admin-warn)' }}> · {logs.warnCount} uyarı</span>
              )}
              <span style={{ color: 'var(--admin-text-dim)' }}> · {logs.groups.length} farklı sorun</span>
            </span>
          )}
        </div>

        {logs.failed ? (
          /* Sorgu patlarsa "hata yok" DEMEYIZ — panelin kör olduğunu söyler.
             Sessiz boşluk, yanlış güven verir. */
          <div style={{ fontSize: '13px', color: 'var(--admin-err)' }}>
            system_logs okunamadı — panel şu an hataları göremiyor.
          </div>
        ) : logs.groups.length === 0 ? (
          <div style={{ color: 'var(--admin-ok)', fontSize: '13px' }}>
            Son {logs.windowDays} günde hata/uyarı yok.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
                {['', 'İşlem / kod', 'Adet', 'Kullanıcı', 'Son görülme'].map((h, i) => (
                  <th key={i} style={{ textAlign: i >= 2 ? 'right' : 'left', padding: '6px 8px', fontWeight: 400 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {logs.groups.map((g) => {
                const tone =
                  g.severity === 'error' ? 'var(--admin-err)'
                  : g.severity === 'warn' ? 'var(--admin-warn)'
                  : 'var(--admin-text-dim)'
                return (
                  <tr key={`${g.operation}-${g.errorCode ?? ''}`} style={{ borderBottom: '1px solid var(--admin-border)' }}>
                    <td style={{ padding: '8px', width: '8px' }}>
                      <span
                        aria-hidden
                        style={{ display: 'block', width: '6px', height: '6px', borderRadius: '50%', background: tone }}
                      />
                    </td>
                    <td style={{ padding: '8px' }}>
                      <div style={{ fontFamily: 'monospace' }}>{g.operation}</div>
                      {g.errorCode && (
                        <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)', fontFamily: 'monospace' }}>
                          {g.errorCode}
                        </div>
                      )}
                      {g.sampleMessage && (
                        <div
                          style={{
                            fontSize: '11px', color: 'var(--admin-text-dim)', marginTop: '2px',
                            maxWidth: '380px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                          }}
                          title={g.sampleMessage}
                        >
                          {g.sampleMessage}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '8px', textAlign: 'right', fontFamily: 'monospace', color: tone }}>
                      {g.count.toLocaleString('tr-TR')}
                    </td>
                    <td style={{ padding: '8px', textAlign: 'right', fontFamily: 'monospace', color: 'var(--admin-text-dim)' }}>
                      {g.affectedUsers || '—'}
                    </td>
                    <td style={{ padding: '8px', textAlign: 'right', color: 'var(--admin-text-dim)', whiteSpace: 'nowrap' }}>
                      {since(g.lastSeen)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}

        {!logs.failed && logs.totalRows >= 1000 && (
          <div style={{ fontSize: '11px', color: 'var(--admin-warn)', marginTop: '8px' }}>
            ⚠ Üst sınıra ulaşıldı (1000 satır) — pencerede daha fazla kayıt olabilir.
          </div>
        )}
      </section>

      {/* ── A10: Import bütünlüğü (migration 0184) ──
          SoundCapsule, Spotify'ın KENDİ haftalık saniyesini veriyor; bizim
          play_events toplamımızla karşılaştırıyoruz. Import "başarılı" dönüp
          eksik olabilir — bu tablo onu görünür kılar (§4.1).
          İlk ölçümde 24 Haz–1 Tem arası 8 günlük ZIP↔API boşluğu buldu. */}
      <section style={{ marginBottom: '36px' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginBottom: '12px' }}>
          <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)' }}>Import bütünlüğü</h2>
          {!coverage.failed && coverage.rows.length > 0 && (
            <span style={{ fontSize: '12px', fontFamily: 'monospace', color: coverage.usersWithGaps > 0 ? 'var(--admin-warn)' : 'var(--admin-ok)' }}>
              {coverage.usersWithGaps > 0
                ? `${coverage.usersWithGaps} kullanıcıda boşluk`
                : 'tümü temiz'}
            </span>
          )}
        </div>

        {coverage.failed ? (
          <div style={{ fontSize: '13px', color: 'var(--admin-err)' }}>
            ⚠ Kapsama sorgusu başarısız — bu &quot;sorun yok&quot; anlamına GELMEZ.
          </div>
        ) : coverage.rows.length === 0 ? (
          <div style={{ fontSize: '13px', color: 'var(--admin-text-dim)' }}>
            SoundCapsule verisi olan kullanıcı yok — karşılaştırılacak referans yok.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
                {['Kullanıcı', 'Hafta', 'Temiz', 'Kısmi', 'Eksik', 'En kötü', 'Durum'].map((h) => (
                  <th key={h} style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {coverage.rows.map((r) => {
                const verdict = coverageVerdict(r)
                const color =
                  verdict === 'eksik' ? 'var(--admin-err)'
                  : verdict === 'incele' ? 'var(--admin-warn)'
                  : 'var(--admin-ok)'
                return (
                  <tr key={r.userId} style={{ borderBottom: '1px solid var(--admin-border)' }}>
                    <td style={{ padding: '8px', fontFamily: 'monospace', fontSize: '11px' }}>
                      {r.userId.slice(0, 8)}
                    </td>
                    <td style={{ padding: '8px', fontFamily: 'monospace' }}>{r.weeksChecked}</td>
                    <td style={{ padding: '8px', fontFamily: 'monospace' }}>{r.weeksOk}</td>
                    <td style={{ padding: '8px', fontFamily: 'monospace' }}>{r.weeksPartial || '—'}</td>
                    <td style={{ padding: '8px', fontFamily: 'monospace' }}>{r.weeksMissing || '—'}</td>
                    <td style={{ padding: '8px', fontFamily: 'monospace' }}>
                      {r.worstPct == null ? '—' : `%${r.worstPct}`}
                    </td>
                    <td style={{ padding: '8px', color }}>{verdict}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}

        <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)', marginTop: '8px' }}>
          &quot;Kısmi&quot; her zaman arıza değildir — ZIP&apos;in bittiği haftaya denk gelen
          kapsül doğal olarak eksik görünür.
        </div>
      </section>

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
