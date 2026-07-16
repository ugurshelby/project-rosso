'use client'

import { useCallback, useState } from 'react'
import { ArrowRight, Check, Loader2, AlertTriangle } from 'lucide-react'
import { Modal } from '@/components/ui/modal'
import { platformConfig } from '@/lib/platforms'
import type { Platform } from '@rosso/shared-types'
import styles from './migrate-panel.module.css'

/**
 * Playlist taşıma paneli (Efendim, 2026-07-11).
 *
 * ÖNCEDEN: taşıma ayrı bir sayfaydı (/migrate) ve playlist sayfasının EN ÜSTÜNDE
 * bir tanıtım kutusu vardı. Efendim: "playlistler ile bu özellik karışık duruyor...
 * playlist detayına girdiğimde bir action buton olur, ona tıklayınca paneller çıkar."
 *
 * Artık: sayfanın ÜSTÜNE açılan panel. Tek playlist (detay sayfası) veya çoklu
 * seçim (kütüphane) — aynı panel ikisine de hizmet eder.
 *
 * DÜZELTİLEN SESSİZ HATA: eski istemci API'ye `syncEnabled` + `conflictPolicy`
 * gönderiyordu, ama API `autoSync` bekliyor (Zod bilinmeyen alanı yok sayar).
 * Yani kullanıcı "otomatik senkron"u açsa bile HİÇBİR ŞEY OLMUYORDU. Artık
 * doğru alan adı gönderiliyor; conflictPolicy motorda hiç kullanılmadığı için
 * arayüzden kaldırıldı (olmayan ayarı sunmuyoruz).
 */

export interface MigratablePlaylist {
  id: string
  name: string
  platform: string
  track_count: number | null
}

interface MigratePanelProps {
  open: boolean
  onClose: () => void
  /** Taşınacak playlist(ler). Tek eleman = detay sayfası akışı. */
  playlists: MigratablePlaylist[]
  /** Kullanıcının bağlı platformları — hedef yalnız bunlardan seçilebilir. */
  connectedPlatforms: Platform[]
}

interface PlaylistOutcome {
  id: string
  name: string
  // 'queued' (FAZ YT-2): playlist kapasiteye sığmadı, kuyruğa alındı — HATA DEĞİL.
  status: 'ok' | 'partial' | 'failed' | 'queued'
  matched: number
  total: number
  error?: string
}

type Stage = 'setup' | 'confirm' | 'running' | 'done'

export function MigratePanel({
  open,
  onClose,
  playlists,
  connectedPlatforms,
}: MigratePanelProps) {
  const [target, setTarget] = useState<Platform | null>(null)
  const [autoSync, setAutoSync] = useState(false)
  const [stage, setStage] = useState<Stage>('setup')
  const [outcomes, setOutcomes] = useState<PlaylistOutcome[]>([])
  const [current, setCurrent] = useState(0)

  /**
   * Panel kapanırken durumu sıfırla — ikinci açılışta eski sonuç görünmesin.
   * Bunu effect'te yapmak "cascading render" uyarısı üretiyordu (haklı olarak:
   * render'dan sonra senkron setState zinciri). Kapanış zaten bir OLAY —
   * sıfırlamanın doğru yeri burası.
   */
  const handleClose = useCallback(() => {
    setTarget(null)
    setAutoSync(false)
    setStage('setup')
    setOutcomes([])
    setCurrent(0)
    onClose()
  }, [onClose])

  // Kaynak platform(lar): seçili playlist'lerden gelir.
  const sources = [...new Set(playlists.map((p) => p.platform))]
  const singleSource = sources.length === 1 ? (sources[0] as Platform) : null

  // Hedef, kaynakla aynı olamaz. Karışık kaynak varsa hedef hiçbiriyle çakışmamalı.
  const targetOptions = connectedPlatforms.filter((p) => !sources.includes(p))

  const totalTracks = playlists.reduce((sum, p) => sum + (p.track_count ?? 0), 0)

  const runMigration = useCallback(async () => {
    if (!target) return
    setStage('running')
    setOutcomes([])

    const results: PlaylistOutcome[] = []

    for (let i = 0; i < playlists.length; i++) {
      const p = playlists[i]!
      setCurrent(i)

      try {
        const res = await fetch('/api/migrate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            playlistId: p.id,
            playlistName: p.name,
            source: p.platform,
            target,
            // API'nin BEKLEDİĞİ alan adı. Eski istemci `syncEnabled` yolluyordu →
            // Zod bunu yok sayıyordu → sync sessizce hiç kurulmuyordu.
            autoSync,
          }),
        })

        const data = (await res.json()) as {
          matched?: number
          total?: number
          status?: string
          error?: string
          queued?: boolean
          totalTracks?: number
        }

        // 202: kapasiteye sığmadı → kuyruğa alındı. HATA DEĞİL, farklı bir sonuç.
        if (res.status === 202 && data.queued) {
          results.push({
            id: p.id,
            name: p.name,
            status: 'queued',
            matched: 0,
            total: data.totalTracks ?? p.track_count ?? 0,
          })
        } else if (!res.ok || data.error) {
          results.push({
            id: p.id,
            name: p.name,
            status: 'failed',
            matched: 0,
            total: p.track_count ?? 0,
            error: data.error ?? `Sunucu hatası (${res.status})`,
          })
          // BUG'DI: burada `continue` vardı → döngü sonundaki setOutcomes'u
          // ATLIYORDU. Her playlist hata verdiğinde (ör. token ölü) sonuç paneli
          // BOMBOŞ açılıyordu — hatayı dürüstçe göstermek için yazılan kod,
          // hatayı gizliyordu. Artık akış döngü sonuna düşüyor.
        } else {
          const matched = data.matched ?? 0
          const total = data.total ?? 0
          results.push({
            id: p.id,
            name: p.name,
            status: total > 0 && matched === total ? 'ok' : matched > 0 ? 'partial' : 'failed',
            matched,
            total,
          })
        }
      } catch {
        results.push({
          id: p.id,
          name: p.name,
          status: 'failed',
          matched: 0,
          total: p.track_count ?? 0,
          error: 'Bağlantı hatası',
        })
      }

      // Her tur sonunda güncelle — hata dalları dahil (yukarıdaki not).
      setOutcomes([...results])
    }

    setStage('done')
  }, [target, autoSync, playlists])

  const title =
    stage === 'done'
      ? 'Taşıma sonucu'
      : playlists.length === 1
        ? 'Playlist’i taşı'
        : `${playlists.length} playlist’i taşı`

  return (
    <Modal open={open} onClose={handleClose} title={title}>
      {/* ── Kurulum: hedef platform + sync ── */}
      {stage === 'setup' && (
        <div className={styles.body}>
          {targetOptions.length === 0 ? (
            <p className={styles.warn}>
              <AlertTriangle size={16} aria-hidden />
              Taşımak için başka bir platform bağlamalısın. Şu an yalnızca{' '}
              {sources.map((s) => platformConfig[s as Platform]?.label ?? s).join(', ')} bağlı.
            </p>
          ) : (
            <>
              <div className={styles.route}>
                <span className={styles.routeChip}>
                  {singleSource
                    ? (platformConfig[singleSource]?.label ?? singleSource)
                    : `${sources.length} platform`}
                </span>
                <ArrowRight size={16} className={styles.routeArrow} aria-hidden />
                <span className={styles.routeChip}>
                  {target ? (platformConfig[target]?.label ?? target) : '?'}
                </span>
              </div>

              <fieldset className={styles.fieldset}>
                <legend className={styles.legend}>Nereye taşınsın?</legend>
                <div className={styles.optionList}>
                  {targetOptions.map((p) => (
                    <button
                      key={p}
                      type="button"
                      className={`${styles.option} ${target === p ? styles.optionActive : ''}`}
                      onClick={() => setTarget(p)}
                      aria-pressed={target === p}
                    >
                      <span
                        className={styles.optionDot}
                        style={{ background: platformConfig[p]?.color }}
                        aria-hidden
                      />
                      {platformConfig[p]?.label ?? p}
                      {target === p && <Check size={16} className={styles.optionCheck} aria-hidden />}
                    </button>
                  ))}
                </div>
              </fieldset>

              <label className={styles.switchRow}>
                <span className={styles.switchText}>
                  <span className={styles.switchTitle}>Otomatik senkron</span>
                  <span className={styles.switchDesc}>
                    Kaynak playlist değişince hedef de her gece güncellenir.
                  </span>
                </span>
                <input
                  type="checkbox"
                  className={styles.switchInput}
                  checked={autoSync}
                  onChange={(e) => setAutoSync(e.target.checked)}
                />
                <span className={styles.switchTrack} aria-hidden>
                  <span className={styles.switchThumb} />
                </span>
              </label>

              <div className={styles.footer}>
                <button type="button" className={styles.btnGhost} onClick={handleClose}>
                  Vazgeç
                </button>
                <button
                  type="button"
                  className={styles.btnPrimary}
                  disabled={!target}
                  onClick={() => setStage('confirm')}
                >
                  Devam
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* ── Onay ── */}
      {stage === 'confirm' && target && (
        <div className={styles.body}>
          <p className={styles.confirmText}>
            <strong>{playlists.length}</strong>{' '}
            {playlists.length === 1 ? 'playlist' : 'playlist'} ve toplam{' '}
            <strong>{totalTracks.toLocaleString('tr-TR')}</strong> şarkı{' '}
            <strong>{platformConfig[target]?.label ?? target}</strong>&apos;a taşınacak.
          </p>
          <p className={styles.confirmNote}>
            Eşleşmeyen şarkılar olabilir — sonuç ekranında hangileri olduğunu göreceksin.
            {autoSync && ' Otomatik senkron kurulacak.'}
          </p>

          <div className={styles.footer}>
            <button type="button" className={styles.btnGhost} onClick={() => setStage('setup')}>
              Geri
            </button>
            <button type="button" className={styles.btnPrimary} onClick={runMigration}>
              Taşı
            </button>
          </div>
        </div>
      )}

      {/* ── Çalışıyor ── */}
      {stage === 'running' && (
        <div className={styles.body}>
          <div className={styles.running}>
            <Loader2 size={22} className={styles.spinner} aria-hidden />
            <span>
              {playlists.length === 1
                ? 'Taşınıyor…'
                : `${current + 1} / ${playlists.length} — ${playlists[current]?.name ?? ''}`}
            </span>
          </div>
          <p className={styles.confirmNote}>
            Şarkılar hedef platformda tek tek aranıyor. Bu biraz sürebilir; pencereyi kapatma.
          </p>
        </div>
      )}

      {/* ── Sonuç ── */}
      {stage === 'done' && (
        <div className={styles.body}>
          <ul className={styles.resultList}>
            {outcomes.map((o) => (
              <li key={o.id} className={styles.resultRow}>
                <span
                  className={`${styles.resultDot} ${
                    o.status === 'ok'
                      ? styles.dotOk
                      : o.status === 'partial'
                        ? styles.dotPartial
                        : o.status === 'queued'
                          ? styles.dotQueued
                          : styles.dotFail
                  }`}
                  aria-hidden
                />
                <span className={styles.resultName}>{o.name}</span>
                <span className={styles.resultCount}>
                  {o.status === 'queued'
                    ? `Kuyruğa alındı · ${o.total} şarkı`
                    : o.status === 'failed' && o.error
                      ? o.error
                      : `${o.matched}/${o.total} şarkı`}
                </span>
              </li>
            ))}
          </ul>

          {/* Kuyruğa alınan varsa açıkla — kullanıcı "neden hemen olmadı?" demesin. */}
          {outcomes.some((o) => o.status === 'queued') && (
            <p className={styles.confirmNote}>
              Bazı playlist&apos;ler günlük taşıma kapasitesini aştığı için kuyruğa alındı.
              İlerlemeyi Playlist&apos;ler sayfasındaki <strong>Taşıma kuyruğu</strong>&apos;ndan
              takip edebilir, dilersen iptal veya erteleyebilirsin.
            </p>
          )}

          <div className={styles.footer}>
            <button type="button" className={styles.btnPrimary} onClick={handleClose}>
              Bitti
            </button>
          </div>
        </div>
      )}
    </Modal>
  )
}
