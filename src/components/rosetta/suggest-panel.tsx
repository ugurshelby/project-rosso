'use client'

import { useCallback, useState } from 'react'
import type { SuggestRow } from '@/lib/rosetta/types'
import styles from './rosetta.module.css'

/**
 * Genişletme paneli — "bu listeyi büyüt".
 *
 * ⚠ Spotify'a HİÇBİR ŞEY YAZMAZ. Yalnız aday gösterir; ekleme kullanıcının
 * kendi playlist ekranından yaptığı ayrı ve bilinçli bir iştir. Dış dünyaya
 * otomatik yazma yok (mood/create-playlist dersi).
 */

interface Props {
  playlists: { id: string; name: string }[]
}

export function SuggestPanel({ playlists }: Props) {
  const [playlistId, setPlaylistId] = useState(playlists[0]?.id ?? '')
  const [rows, setRows] = useState<SuggestRow[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState<string | null>(null)

  const run = useCallback(async () => {
    if (!playlistId) return
    setLoading(true)
    setStatus(null)
    setRows(null)
    try {
      const res = await fetch(
        `/api/rosetta/gate?playlist=${encodeURIComponent(playlistId)}&suggest=1&limit=25`,
      )
      if (!res.ok) {
        setStatus('Öneri alınamadı')
        return
      }
      const json = (await res.json()) as { suggestions: SuggestRow[] }
      setRows(json.suggestions)
      if (json.suggestions.length === 0) {
        setStatus(
          'Aday bulunamadı. Bu listenin anayasasında "aranan his" seçili mi ve o etiketlerin mihenk taşı var mı?',
        )
      }
    } catch {
      setStatus('Ağ hatası')
    } finally {
      setLoading(false)
    }
  }, [playlistId])

  return (
    <div className={styles.facetGroup}>
      <div className={styles.inlineForm}>
        <select
          value={playlistId}
          onChange={(e) => setPlaylistId(e.target.value)}
          className={styles.select}
          aria-label="Playlist seç"
        >
          {playlists.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={styles.primaryButton}
          onClick={run}
          disabled={loading || !playlistId}
        >
          {loading ? 'Bekçi çalışıyor…' : 'Aday şarkıları göster'}
        </button>
      </div>

      <p className={styles.criterion}>
        Kendi dinlediğin ama bu listede olmayan şarkılardan, anayasadan geçenler. Dış kaynak yok.
        Bu ekran Spotify&apos;a hiçbir şey yazmaz.
      </p>

      {status && (
        <div className={styles.empty} role="status">
          {status}
        </div>
      )}

      {rows && rows.length > 0 && (
        <div className={styles.rows}>
          {rows.map((r) => (
            <div key={r.track_id} className={styles.row}>
              <div className={styles.rowMain}>
                <span className={styles.rowTitle}>{r.title}</span>
                <span className={styles.rowSub}>
                  {/* Sayı Türkçe binlik ayraçla — dashboard-design §3.5 */}
                  {r.artist_name ?? '—'} · {r.play_count.toLocaleString('tr-TR')} dinleme
                </span>
              </div>
              <span
                className={`${styles.classBadge} ${
                  r.verdict === 'accepted' ? styles.badgeOk : styles.badgeWeak
                }`}
              >
                {r.verdict === 'accepted' ? 'uygun' : 'sınırda'}
              </span>
              <span className={styles.rowNum}>{r.score ?? '—'}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
