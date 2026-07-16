'use client'

import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, X, Pause, Play, Clock, Loader2 } from 'lucide-react'
import { platformConfig } from '@/lib/platforms'
import type { Platform } from '@rosso/shared-types'
import styles from './migration-queue.module.css'

/**
 * Taşıma kuyruğu paneli (FAZ YT-2 UI, Efendim'in isteği).
 *
 * Efendim: "233 şarkılık playlistim var, bunu taşımak günler sürer, bunu
 * görmeliyim... şu kadar şarkıdan şu kadarı taşındı şu tarihte hazır olacak...
 * pending işi iptal edebilir veya erteleyebilirim... sırasını seçebileyim."
 *
 * Bu panel yalnızca BEKLEYEN iş varsa görünür. Boşsa hiç render edilmez —
 * sayfayı meşgul etmez.
 */

interface QueueRow {
  id: string
  playlist_name: string
  source: string
  target: string
  status: string
  queue_position: number
  total_tracks: number
  done_tracks: number
  failed_tracks: number
  daily_limit: number
  capacity_today: number
  eta_days: number
}

function etaText(row: QueueRow): string {
  if (row.status === 'paused') return 'Ertelendi'
  const remaining = row.total_tracks - row.done_tracks - row.failed_tracks
  if (remaining <= 0) return 'Tamamlanıyor…'
  if (row.eta_days <= 0) return 'Bugün hazır olacak'
  if (row.eta_days === 1) return 'Yarın hazır olacak'

  // "X gün sürer" — kesin tarih yerine yaklaşık (havuz paylaşımlı, tahmin).
  const d = new Date()
  d.setDate(d.getDate() + row.eta_days)
  const tarih = d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })
  return `~${row.eta_days} gün · ${tarih} civarı hazır`
}

export function MigrationQueuePanel() {
  const [rows, setRows] = useState<QueueRow[] | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/migrate/queue')
      if (!res.ok) return
      const data = (await res.json()) as { queue: QueueRow[] }
      setRows(data.queue)
    } catch {
      // Sessiz: panel bir bonus, sayfayı bloklamamalı.
    }
  }, [])

  useEffect(() => {
    // Yükleme ve periyodik tazeleme yalnızca zamanlayıcı üzerinden — böylece
    // effect gövdesinde SENKRON setState olmaz (cascading render uyarısı).
    let active = true
    const tick = () => {
      if (active) void load()
    }
    tick()
    const t = setInterval(tick, 15_000)
    return () => {
      active = false
      clearInterval(t)
    }
  }, [load])

  const act = useCallback(
    async (queueId: string, action: 'cancel' | 'pause' | 'resume') => {
      setBusy(queueId)
      try {
        await fetch('/api/migrate/queue', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ queueId, action }),
        })
        await load()
      } finally {
        setBusy(null)
      }
    },
    [load],
  )

  // Hiç bekleyen iş yoksa paneli hiç gösterme.
  if (!rows || rows.length === 0) return null

  return (
    <section className={styles.panel} aria-label="Taşıma kuyruğu">
      <h2 className={styles.heading}>Taşıma kuyruğu</h2>

      <ul className={styles.list}>
        {rows.map((row) => {
          const remaining = row.total_tracks - row.done_tracks - row.failed_tracks
          const pct =
            row.total_tracks > 0
              ? Math.round((row.done_tracks / row.total_tracks) * 100)
              : 0
          const isPaused = row.status === 'paused'
          const isRunning = row.status === 'running'

          return (
            <li key={row.id} className={styles.item}>
              <div className={styles.itemHead}>
                <div className={styles.route}>
                  <span className={styles.playlistName}>{row.playlist_name}</span>
                  <span className={styles.routeChips}>
                    <span className={styles.chip}>
                      {platformConfig[row.source as Platform]?.label ?? row.source}
                    </span>
                    <ArrowRight size={12} aria-hidden />
                    <span className={styles.chip}>
                      {platformConfig[row.target as Platform]?.label ?? row.target}
                    </span>
                  </span>
                </div>

                <div className={styles.actions}>
                  {isPaused ? (
                    <button
                      type="button"
                      className={styles.actionBtn}
                      onClick={() => act(row.id, 'resume')}
                      disabled={busy === row.id}
                      aria-label="Devam ettir"
                      title="Devam ettir"
                    >
                      <Play size={16} aria-hidden />
                    </button>
                  ) : (
                    <button
                      type="button"
                      className={styles.actionBtn}
                      onClick={() => act(row.id, 'pause')}
                      disabled={busy === row.id}
                      aria-label="Ertele"
                      title="Ertele"
                    >
                      <Pause size={16} aria-hidden />
                    </button>
                  )}
                  <button
                    type="button"
                    className={`${styles.actionBtn} ${styles.cancelBtn}`}
                    onClick={() => act(row.id, 'cancel')}
                    disabled={busy === row.id}
                    aria-label="İptal et"
                    title="İptal et"
                  >
                    <X size={16} aria-hidden />
                  </button>
                </div>
              </div>

              {/* İlerleme çubuğu */}
              <div
                className={styles.progressTrack}
                role="progressbar"
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className={`${styles.progressFill} ${isPaused ? styles.progressPaused : ''}`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className={styles.itemFoot}>
                <span className={styles.count}>
                  {row.done_tracks} / {row.total_tracks} şarkı taşındı
                  {row.failed_tracks > 0 && (
                    <span className={styles.failed}> · {row.failed_tracks} bulunamadı</span>
                  )}
                </span>
                <span className={styles.eta}>
                  {isRunning ? (
                    <Loader2 size={13} className={styles.spin} aria-hidden />
                  ) : (
                    <Clock size={13} aria-hidden />
                  )}
                  {etaText(row)}
                </span>
              </div>

              {remaining > 0 && !isPaused && (
                <p className={styles.hint}>
                  Günlük {row.daily_limit} şarkı taşınabiliyor. Bugün kalan kapasite:{' '}
                  {row.capacity_today}.
                </p>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
