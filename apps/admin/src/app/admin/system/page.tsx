import { createServiceClient } from '@/lib/supabase/server'
import { getAdminStats } from '@/lib/admin/stats'
import { getSystemLogsSummary } from '@/lib/admin/system-logs'
import { getImportCoverage, coverageVerdict } from '@/lib/admin/import-coverage'
import {
  getCronWatch,
  CRON_STATE_COLOR,
  CRON_STATE_LABEL,
  type CronWatchSummary,
} from '@/lib/admin/cron-watch'
import {
  getWorkerHealth,
  WORKER_STATE_COLOR,
  WORKER_STATE_LABEL,
} from '@/lib/admin/worker-health'
import { CooldownDeleteButton } from './cooldown-delete-button'

/** "3 saat önce" — mutlak zaman yanında tazelik hissi. */
function since(iso: string): string {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.round(hours / 24)}d ago`
}

export const dynamic = 'force-dynamic'

/**
 * FAZ ADMIN-V2 — bölüm bazlı hata yalıtımı (2026-08-13).
 *
 * ─── Önceki hâlin kusuru (ölçüldü) ──────────────────────────────────────
 * Bu sayfa dört veri kaynağını `Promise.all` ile çekiyordu. `Promise.all`
 * **ilk reddedende** tümüyle reddeder: tek bir sorgunun patlaması
 * (bir tablo kilidi, bir tip uyuşmazlığı, ağ hatası) **tüm sayfayı**
 * çökertirdi.
 *
 * Bu, kontrol kulesi için en kötü kırılma biçimi: Efendim'in arızayı
 * görmesi gereken an, panelin kendisi de düşmüş olur. Üstelik hata
 * sayfası "neyin patladığını" söylemez — 4 kaynaktan hangisi olduğu
 * belirsiz kalır.
 *
 * Efendim'in şartı buydu: *"Rosso çökse bile admin ayakta kalmalı."*
 *
 * `allSettled` ile her bölüm kendi başına yaşar veya ölür; ölen bölüm
 * kendi yerinde **neden öldüğünü yazar**, diğerleri çalışmaya devam eder.
 */
async function settle<T>(
  promise: Promise<T>,
  label: string
): Promise<{ data: T | null; error: string | null }> {
  try {
    return { data: await promise, error: null }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    // Teşhis panelde görünür — sessiz boşluk yanlış güven verir.
    return { data: null, error: `Could not load ${label}: ${msg.slice(0, 160)}` }
  }
}

/** Bir bölüm çöktüğünde onun yerinde duran uyarı. */
function SectionError({ message }: { message: string }) {
  return (
    <div
      style={{
        fontSize: '13px',
        color: 'var(--admin-err)',
        border: '1px solid var(--admin-err)',
        borderRadius: '6px',
        padding: '10px 12px',
      }}
    >
      {message}
    </div>
  )
}

export default async function AdminSystemPage() {
  const client = await createServiceClient()

  const [statsRes, logsRes, coverageRes, cron, workerHealthRes] = await Promise.all([
    settle(getAdminStats(client), 'Stats'),
    settle(getSystemLogsSummary(client, { windowDays: 7 }), 'Error stream'),
    settle(getImportCoverage(client), 'Import coverage'),
    settle(getCronWatch(client, { windowDays: 7 }), 'Cron watch'),
    settle(getWorkerHealth(), 'Worker health'),
  ])

  /*
   * Çöken bölüm için güvenli varsayılan.
   *
   * ⚠ `failed: true` bilinçli: alt bileşenler zaten bu bayrağı
   * *"panel şu an kör"* uyarısı göstermek için kullanıyor. Boş bir
   * nesne dönmek "veri yok, her şey temiz" gibi okunurdu — sessiz
   * boşluk yanlış güven verir (v1'in kurucu dersi).
   */
  const logs = logsRes.data ?? {
    windowDays: 7,
    totalRows: 0,
    errorCount: 0,
    warnCount: 0,
    groups: [],
    failed: true,
  }
  const coverage = coverageRes.data ?? {
    rows: [],
    usersWithGaps: 0,
    failed: true,
  }
  const stats = statsRes.data

  const enrichmentPct =
    stats && stats.tracks.total > 0
      ? Math.round((stats.tracks.withGenres / stats.tracks.total) * 100)
      : 0

  return (
    <div style={{ maxWidth: '800px' }}>
      <h1 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '24px' }}>Sistem</h1>

      {/* ── Cron nöbetçisi (FAZ ADMIN-GÖRÜNÜRLÜK v3, 2026-08-13) ──
          EN ÜSTTE ve hata akışından da ÖNCE. Reason: v1 "olan hataları"
          gösteriyor, bu bölüm "OLMAYAN koşuları" gösteriyor — ve sessiz
          ölüm, gürültülü hatadan tehlikelidir çünkü hiçbir yerde iz
          bırakmaz. Canlıda iki gerçek arıza bu yüzden görülmemişti:
          `playlist_reco_pkg` 53 saattir ölüydü, `taste_refresh` 7 gündür
          her gece partial bitiyordu. */}
      {cron.error ? (
        <section style={{ marginBottom: '36px' }}>
          <SectionError message={cron.error} />
        </section>
      ) : cron.data ? (
        <CronWatchSection cron={cron.data} />
      ) : null}

      {/* ── Hata akışı (FAZ ADMIN-GÖRÜNÜRLÜK v1) ──
          EN ÜSTTE: panelin ilk gösterdiği şey arıza olmalı. Bu tablo 2026-08-02
          öncesinde HİÇ okunmuyordu; 331 kayıt birikmişti ve Yankı'nın 403'ü
          126 kez tekrarlamıştı — kimse görmedi. */}
      <section style={{ marginBottom: '36px' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginBottom: '12px' }}>
          <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)' }}>
            Errors (last {logs.windowDays} days)
          </h2>
          {!logs.failed && logs.totalRows > 0 && (
            <span style={{ fontSize: '12px', fontFamily: 'monospace' }}>
              <span style={{ color: 'var(--admin-err)' }}>{logs.errorCount} errors</span>
              {logs.warnCount > 0 && (
                <span style={{ color: 'var(--admin-warn)' }}> · {logs.warnCount} warnings</span>
              )}
              <span style={{ color: 'var(--admin-text-dim)' }}> · {logs.groups.length} distinct issues</span>
            </span>
          )}
        </div>

        {logs.failed ? (
          /* Sorgu patlarsa "hata yok" DEMEYIZ — panelin kör olduğunu söyler.
             Sessiz boşluk, yanlış güven verir. */
          <div style={{ fontSize: '13px', color: 'var(--admin-err)' }}>
            Could not read system_logs — the panel cannot see errors right now.
          </div>
        ) : logs.groups.length === 0 ? (
          <div style={{ color: 'var(--admin-ok)', fontSize: '13px' }}>
            Last {logs.windowDays} days, no errors/warnings.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
                {['', 'Action / code', 'Adet', 'User', 'Last seen'].map((h, i) => (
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
                      {g.count.toLocaleString('en-US')}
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
            ⚠ Hit the cap (1000 rows) — more records may exist in the window.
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
          <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)' }}>Import integrity</h2>
          {!coverage.failed && coverage.rows.length > 0 && (
            <span style={{ fontSize: '12px', fontFamily: 'monospace', color: coverage.usersWithGaps > 0 ? 'var(--admin-warn)' : 'var(--admin-ok)' }}>
              {coverage.usersWithGaps > 0
                ? `${coverage.usersWithGaps} users with gaps`
                : 'all clear'}
            </span>
          )}
        </div>

        {coverage.failed ? (
          <div style={{ fontSize: '13px', color: 'var(--admin-err)' }}>
            ⚠ Coverage query failed — this does NOT mean &quot;no problem&quot;.
          </div>
        ) : coverage.rows.length === 0 ? (
          <div style={{ fontSize: '13px', color: 'var(--admin-text-dim)' }}>
            No users with SoundCapsule data — nothing to compare against.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
                {['User', 'Week', 'Clean', 'Partial', 'Missing', 'Worst', 'Status'].map((h) => (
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
        <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', marginBottom: '12px' }}>API quotas</h2>
        {!stats ? (
          <SectionError message={statsRes.error ?? 'Could not load stats'} />
        ) : stats.cooldowns.length === 0 ? (
          <div style={{ color: 'var(--admin-ok)', fontSize: '13px' }}>No active quotas — all providers are free.</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
                {['Provider', 'Opened', 'Neden', ''].map((h) => (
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
                    <td style={{ padding: '8px' }}>{new Date(c.blocked_until).toLocaleString('en-US')}</td>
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
        {!stats ? (
          <SectionError message={statsRes.error ?? 'Could not load stats'} />
        ) : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '12px' }}>
              {([
                ['Toplam', stats.tracks.total],
                ['Genre var', stats.tracks.withGenres],
                ['Bekliyor', stats.tracks.pending],
                ['Failed', stats.tracks.failedAt],
              ] as [string, number][]).map(([label, val]) => (
                <div key={label} style={{ border: '1px solid var(--admin-border)', borderRadius: '4px', padding: '10px 12px', backgroundColor: 'var(--admin-surface)' }}>
                  <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)', marginBottom: '4px' }}>{label}</div>
                  <div style={{ fontVariantNumeric: 'tabular-nums' }}>{val.toLocaleString('en-US')}</div>
                </div>
              ))}
            </div>
            <div style={{ height: '4px', backgroundColor: 'var(--admin-border)', borderRadius: '2px' }}>
              <div style={{ height: '100%', width: `${enrichmentPct}%`, backgroundColor: 'var(--admin-accent)', borderRadius: '2px' }} />
            </div>
            <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)', marginTop: '6px' }}>{enrichmentPct}% complete</div>
            {stats.lastEnrichmentRun && (
              <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)', marginTop: '4px' }}>
                Son enrichment: {stats.lastEnrichmentRun.outcome} — {new Date(stats.lastEnrichmentRun.created_at).toLocaleString('en-US')}
              </div>
            )}
          </>
        )}
      </section>

      {/* Service & Worker Diagnostics */}
      <section>
        <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', marginBottom: '12px' }}>Worker & Service Health</h2>
        {workerHealthRes.data && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              padding: '14px 16px',
              borderLeft: `3px solid ${WORKER_STATE_COLOR[workerHealthRes.data.state]}`,
              backgroundColor: 'var(--admin-surface)',
              borderRadius: '6px',
              fontSize: '13px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  color: WORKER_STATE_COLOR[workerHealthRes.data.state],
                  border: `1px solid ${WORKER_STATE_COLOR[workerHealthRes.data.state]}`,
                  borderRadius: '2px',
                  padding: '2px 6px',
                }}
              >
                {WORKER_STATE_LABEL[workerHealthRes.data.state]}
              </span>
              <span style={{ color: 'var(--admin-text)' }}>
                {workerHealthRes.data.reason}
              </span>
            </div>
            {workerHealthRes.data.latencyMs !== null && (
              <span style={{ fontSize: '12px', fontFamily: 'monospace', color: 'var(--admin-text-dim)' }}>
                {workerHealthRes.data.latencyMs}ms
              </span>
            )}
          </div>
        )}
      </section>
    </div>
  )
}

/**
 * Cron nöbetçisi bölümü (FAZ ADMIN-GÖRÜNÜRLÜK v3).
 *
 * Gösterim ilkesi v1 ile aynı: **arıza önce, sessizlik yok.**
 * `getCronWatch` zaten stale → degraded → unknown → ok sırasıyla
 * döndürüyor; burada yalnız render var.
 */
function CronWatchSection({ cron }: { cron: CronWatchSummary }) {
  const sorunlu = cron.staleCount + cron.degradedCount

  return (
    <section style={{ marginBottom: '36px' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginBottom: '12px' }}>
        <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)' }}>Cron watch</h2>
        {cron.failed ? null : sorunlu > 0 ? (
          <span style={{ fontSize: '12px', fontFamily: 'monospace' }}>
            {cron.staleCount > 0 && (
              <span style={{ color: 'var(--admin-err)' }}>{cron.staleCount} stopped</span>
            )}
            {cron.staleCount > 0 && cron.degradedCount > 0 && (
              <span style={{ color: 'var(--admin-text-dim)' }}> · </span>
            )}
            {cron.degradedCount > 0 && (
              <span style={{ color: 'var(--admin-warn)' }}>{cron.degradedCount} sorunlu</span>
            )}
          </span>
        ) : (
          <span style={{ fontSize: '12px', fontFamily: 'monospace', color: 'var(--admin-ok)' }}>
            {cron.statuses.length} jobs on time
          </span>
        )}
      </div>

      {cron.failed ? (
        /* Sorgu patlarsa "hepsi düzenli" DEMEYİZ — nöbetçinin kör
           olduğunu söyleriz. Sessiz boşluk yanlış güven verir. */
        <div style={{ fontSize: '13px', color: 'var(--admin-err)' }}>
          Could not read pipeline_runs — watch is blind, cron status unknown.
        </div>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
              {['', 'Job', 'Status', 'Description'].map((h, i) => (
                <th key={i} style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cron.statuses.map((s) => {
              const tone = CRON_STATE_COLOR[s.state]
              return (
                <tr
                  key={s.runType}
                  style={{
                    borderBottom: '1px solid var(--admin-border)',
                    // Sağlıklı satırlar geri çekilir — göz arızaya gitsin.
                    opacity: s.state === 'ok' ? 0.55 : 1,
                  }}
                >
                  <td style={{ padding: '8px', width: '8px' }}>
                    <span
                      aria-hidden
                      style={{
                        display: 'block',
                        width: '6px',
                        height: '6px',
                        borderRadius: '50%',
                        background: tone,
                      }}
                    />
                  </td>
                  <td style={{ padding: '8px' }}>
                    <div>{s.label}</div>
                    <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)', fontFamily: 'monospace' }}>
                      {s.runType}
                    </div>
                  </td>
                  <td style={{ padding: '8px', color: tone, fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                    {CRON_STATE_LABEL[s.state]}
                  </td>
                  <td style={{ padding: '8px', color: 'var(--admin-text-dim)' }}>{s.reason}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </section>
  )
}
