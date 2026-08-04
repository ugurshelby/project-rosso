'use client'

import { useCallback, useMemo, useState } from 'react'
import type { OffenderRow, PlaylistTrackRaw } from '@/lib/rosetta/queries'
import type { PendingSyncRow, SuggestRow, TrackDecision } from '@/lib/rosetta/types'
import styles from './rosetta.module.css'

/**
 * Playlist tezgâhı — Efendim'in tarifi (2026-08-04).
 *
 * İki panel: **ÖNERİLER** (bu listeye yakışacaklar) ve **KALDIRMA** (havayı
 * bozanlar). Her satırda iki kalıcı karar butonu:
 *   · "bir daha önerme"  → o şarkı bir daha bu listeye önerilmez
 *   · "bu kalıcı"        → bekçi ne derse desin bozan sayılmaz
 *
 * ⚠ Hiçbir buton Spotify'a ANINDA yazmaz. İşaretler birikir, kullanıcı
 * "Spotify'a senkronla" der. Silme geri alınamaz — iki aşama şart.
 *
 * ⚠ İyimser güncelleme: satır tıklanır tıklanmaz listeden düşer. Sunucu
 * hatası olursa geri gelir ve hata gösterilir — sessizce yutulmaz.
 */

interface Props {
  playlistId: string
  playlistName: string
  spotifyId: string | null
  tracks: PlaylistTrackRaw[]
  offenders: OffenderRow[]
  suggestions: SuggestRow[]
  pending: PendingSyncRow[]
  /** Ad önerileri — ikincil özellik, boş olabilir. */
  nameIdeas: string[]
}

type Panel = 'suggest' | 'offenders' | 'tracks'

const tr = (n: number) => n.toLocaleString('tr-TR')

function sure(ms: number | null): string {
  if (!ms) return '—'
  const dk = Math.floor(ms / 60000)
  const sn = Math.floor((ms % 60000) / 1000)
  return `${dk}:${sn.toString().padStart(2, '0')}`
}

export function PlaylistWorkbench({
  playlistId,
  playlistName,
  spotifyId,
  tracks,
  offenders,
  suggestions,
  pending,
  nameIdeas,
}: Props) {
  const [panel, setPanel] = useState<Panel>('suggest')
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [syncing, setSyncing] = useState(false)
  const [syncMsg, setSyncMsg] = useState<string | null>(null)

  // Yerel kararlar — sunucudan gelen listelerin üstüne biner.
  const [decided, setDecided] = useState<Record<string, TrackDecision>>(() => {
    const m: Record<string, TrackDecision> = {}
    for (const t of tracks) if (t.decision) m[t.track_id] = t.decision
    return m
  })
  const [queued, setQueued] = useState<PendingSyncRow[]>(pending)

  const visibleOffenders = useMemo(
    () => offenders.filter((o) => !decided[o.track_id]),
    [offenders, decided],
  )
  const visibleSuggestions = useMemo(
    () => suggestions.filter((s) => !decided[s.track_id]),
    [suggestions, decided],
  )

  const decide = useCallback(
    async (
      trackId: string,
      decision: TrackDecision,
      meta: { title: string; artist: string | null },
      globalNever = false,
    ) => {
      if (busy) return
      setBusy(trackId)
      setError(null)
      // İyimser: satır hemen düşsün.
      setDecided((p) => ({ ...p, [trackId]: decision }))
      try {
        const res = await fetch('/api/rosetta/decision', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            playlist_id: playlistId,
            track_id: trackId,
            decision,
            global_never: globalNever,
          }),
        })
        if (!res.ok) {
          // Geri al — kullanıcı kaydedilmemiş bir kararı kaydedilmiş sanmasın.
          setDecided((p) => {
            const n = { ...p }
            delete n[trackId]
            return n
          })
          setError('Kaydedilemedi — tekrar dene')
          return
        }
        if (decision === 'add' || decision === 'remove') {
          setQueued((q) => [
            ...q.filter((x) => x.track_id !== trackId),
            {
              track_id: trackId,
              spotify_track_id: null,
              title: meta.title,
              artist_name: meta.artist,
              decision,
            },
          ])
        }
      } catch {
        setDecided((p) => {
          const n = { ...p }
          delete n[trackId]
          return n
        })
        setError('Ağ hatası — tekrar dene')
      } finally {
        setBusy(null)
      }
    },
    [busy, playlistId],
  )

  const sync = useCallback(async () => {
    if (syncing || queued.length === 0) return
    setSyncing(true)
    setSyncMsg(null)
    try {
      const res = await fetch('/api/rosetta/sync', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ playlist_id: playlistId }),
      })
      const json = (await res.json()) as {
        ok?: boolean
        added?: number
        removed?: number
        skipped?: string[]
        error?: string
        retry_after_seconds?: number
      }
      if (res.status === 429) {
        setSyncMsg(
          `Spotify hız sınırı — ${json.retry_after_seconds ?? '?'} sn sonra tekrar dene`,
        )
        return
      }
      if (!res.ok) {
        setSyncMsg(
          json.error === 'playlist_not_on_spotify'
            ? 'Bu liste Spotify’da yok — senkronlanamaz'
            : 'Senkron başarısız',
        )
        return
      }
      const parcalar: string[] = []
      if (json.added) parcalar.push(`${tr(json.added)} eklendi`)
      if (json.removed) parcalar.push(`${tr(json.removed)} çıkarıldı`)
      if (json.skipped?.length) parcalar.push(`${json.skipped.length} şarkı atlandı (Spotify’da yok)`)
      setSyncMsg(parcalar.length ? parcalar.join(' · ') : 'Uygulanacak değişiklik yoktu')
      setQueued([])
    } catch {
      setSyncMsg('Ağ hatası — tekrar dene')
    } finally {
      setSyncing(false)
    }
  }, [syncing, queued.length, playlistId])

  return (
    <div className={styles.annotate}>
      {/* Senkron şeridi — bekleyen varsa üstte, görmezden gelinemez */}
      {queued.length > 0 && (
        <div className={styles.syncBar}>
          <span className={styles.syncText}>
            <strong>{tr(queued.length)}</strong> değişiklik Spotify&apos;a uygulanmayı bekliyor
            {!spotifyId && ' · ⚠ bu liste Spotify’da yok'}
          </span>
          <button
            type="button"
            className={styles.primaryButton}
            onClick={sync}
            disabled={syncing || !spotifyId}
          >
            {syncing ? 'Uygulanıyor…' : 'Spotify’a senkronla'}
          </button>
          {syncMsg && (
            <span className={styles.statusText} role="status">
              {syncMsg}
            </span>
          )}
        </div>
      )}

      {/* Ad önerisi — ikincil, sessiz durur */}
      {nameIdeas.length > 0 && (
        <div className={styles.facetGroup}>
          <div className={styles.facetHead}>
            <span className={styles.facetLabel}>AD ÖNERİSİ</span>
            <span className={styles.facetQuestion}>
              &quot;{playlistName}&quot; yerine
            </span>
          </div>
          <div className={styles.chips}>
            {nameIdeas.map((n) => (
              <span key={n} className={styles.chip}>
                {n}
              </span>
            ))}
          </div>
          <p className={styles.criterion}>
            Adı Spotify&apos;dan sen değiştirirsin — Rosso liste adına dokunmaz.
          </p>
        </div>
      )}

      <nav className={styles.tabs} aria-label="Tezgâh bölümleri">
        {(
          [
            ['suggest', `Öneriler${visibleSuggestions.length ? ` (${visibleSuggestions.length})` : ''}`],
            ['offenders', `Kaldırma${visibleOffenders.length ? ` (${visibleOffenders.length})` : ''}`],
            ['tracks', `Liste (${tr(tracks.length)})`],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setPanel(k)}
            className={`${styles.tab} ${panel === k ? styles.tabActive : ''}`}
            aria-pressed={panel === k}
          >
            {label}
          </button>
        ))}
      </nav>

      {error && (
        <p className={styles.warn} role="status">
          {error}
        </p>
      )}

      {/* ── ÖNERİLER ── */}
      {panel === 'suggest' && (
        <div className={styles.rows}>
          {visibleSuggestions.length === 0 ? (
            <div className={styles.empty}>
              Öneri yok. Bu listenin anayasasında &quot;aranan his&quot; seçili mi ve o
              etiketlerin mihenk taşı var mı? (Gelişmiş → Anayasalar)
            </div>
          ) : (
            visibleSuggestions.map((s) => (
              <div key={s.track_id} className={styles.row}>
                <div className={styles.rowMain}>
                  <span className={styles.rowTitle}>{s.title}</span>
                  <span className={styles.rowSub}>
                    {s.artist_name ?? '—'} · {tr(s.play_count)} dinleme
                  </span>
                </div>
                <span className={styles.rowNum}>{s.score ?? '—'}</span>
                <div className={styles.rowActions}>
                  <button
                    type="button"
                    className={styles.primaryButton}
                    disabled={busy === s.track_id}
                    onClick={() =>
                      decide(s.track_id, 'add', { title: s.title, artist: s.artist_name })
                    }
                  >
                    Ekle
                  </button>
                  <button
                    type="button"
                    className={styles.ghostButton}
                    disabled={busy === s.track_id}
                    onClick={() =>
                      decide(
                        s.track_id,
                        'never_suggest',
                        { title: s.title, artist: s.artist_name },
                        true,
                      )
                    }
                    title="Bu şarkı bir daha önerilmesin"
                  >
                    Bir daha önerme
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ── KALDIRMA ── */}
      {panel === 'offenders' && (
        <div className={styles.rows}>
          {visibleOffenders.length === 0 ? (
            <div className={styles.empty}>
              Bu listenin havasını bozan şarkı bulunamadı. Bekçi ancak anayasada &quot;aranan
              his&quot; ve mihenk taşı varsa konuşabilir.
            </div>
          ) : (
            visibleOffenders.map((o) => (
              <div key={o.track_id} className={styles.row}>
                <div className={styles.rowMain}>
                  <span className={styles.rowTitle}>{o.title}</span>
                  <span className={styles.rowSub}>
                    {o.artist_name ?? '—'}
                    {o.reason && ` · ${o.reason}`}
                  </span>
                </div>
                <span className={styles.rowNum}>{o.score ?? '—'}</span>
                <div className={styles.rowActions}>
                  <button
                    type="button"
                    className={styles.dangerButton}
                    disabled={busy === o.track_id}
                    onClick={() =>
                      decide(o.track_id, 'remove', { title: o.title, artist: o.artist_name })
                    }
                  >
                    Çıkar
                  </button>
                  <button
                    type="button"
                    className={styles.ghostButton}
                    disabled={busy === o.track_id}
                    onClick={() =>
                      decide(o.track_id, 'keep', { title: o.title, artist: o.artist_name })
                    }
                    title="Bekçi ne derse desin bu şarkı kalıcı"
                  >
                    Bu kalıcı
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ── LİSTE ── */}
      {panel === 'tracks' && (
        <div className={styles.rows}>
          {tracks.map((t) => {
            const d = decided[t.track_id]
            return (
              <div key={t.track_id} className={styles.row}>
                <div className={styles.rowMain}>
                  <span className={styles.rowTitle}>{t.title}</span>
                  <span className={styles.rowSub}>
                    {t.artist_name ?? '—'} · {sure(t.duration_ms)}
                  </span>
                </div>
                {d && (
                  <span className={styles.classBadge}>
                    {d === 'remove'
                      ? 'çıkarılacak'
                      : d === 'add'
                        ? 'eklenecek'
                        : d === 'keep'
                          ? 'kalıcı'
                          : 'önerilmeyecek'}
                  </span>
                )}
                {!d && (
                  <div className={styles.rowActions}>
                    <button
                      type="button"
                      className={styles.ghostButton}
                      disabled={busy === t.track_id}
                      onClick={() =>
                        decide(t.track_id, 'remove', { title: t.title, artist: t.artist_name })
                      }
                    >
                      Çıkar
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
