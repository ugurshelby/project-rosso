'use client'

import { useState } from 'react'
import { Plus, Check, Loader2 } from 'lucide-react'
import type { MoodKey } from '@/lib/analytics/mood'
import styles from './mood.module.css'

interface MoodTrackItem {
  trackId: string | null
  title: string
  artistName: string | null
  imageUrl: string | null
  moodPlayCount: number
}

interface MoodTrackListProps {
  moodKey: MoodKey
  moodTitle: string
  tracks: MoodTrackItem[]
}

type AddState = 'idle' | 'loading' | 'done' | 'error'

export function MoodTrackList({ moodKey, moodTitle, tracks }: MoodTrackListProps) {
  const [addState, setAddState] = useState<AddState>('idle')
  const [message, setMessage] = useState<string | null>(null)

  async function addToSpotify() {
    setAddState('loading')
    setMessage(null)
    try {
      const res = await fetch('/api/mood/create-playlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ moodKey, platforms: ['spotify'] }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Oluşturulamadı')
      const added = data.result?.outcomes?.[0]?.trackCount ?? 0
      setAddState('done')
      setMessage(`${added} şarkı Spotify'a eklendi.`)
    } catch (err) {
      setAddState('error')
      setMessage(err instanceof Error ? err.message : 'Bir hata oluştu.')
    }
  }

  if (tracks.length === 0) {
    return (
      <div className={styles.empty} role="status">
        <p className={styles.emptyText}>Bu an için henüz yeterli dinleme yok.</p>
        <p className={styles.emptyHint}>Dinledikçe bu liste dolacak.</p>
      </div>
    )
  }

  return (
    <>
      <div className={styles.detailActions}>
        <button
          type="button"
          className={styles.spotifyBtn}
          onClick={addToSpotify}
          disabled={addState === 'loading' || addState === 'done'}
        >
          {addState === 'loading' ? (
            <Loader2 size={16} className={styles.spin} aria-hidden />
          ) : addState === 'done' ? (
            <Check size={16} aria-hidden />
          ) : (
            <Plus size={16} aria-hidden />
          )}
          {addState === 'done' ? 'Eklendi' : "Spotify'a ekle"}
        </button>
        {message && (
          <span
            className={addState === 'error' ? styles.actionMsgError : styles.actionMsg}
            role="status"
          >
            {message}
          </span>
        )}
      </div>

      <ol className={styles.trackList} aria-label={`${moodTitle} şarkıları`}>
        {tracks.map((t, i) => (
          <li key={t.trackId ?? `${t.title}-${i}`} className={styles.trackRow}>
            <span className={styles.trackRank}>{i + 1}</span>
            <div className={styles.trackThumb} aria-hidden>
              {t.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={t.imageUrl} alt="" className={styles.trackThumbImg} />
              ) : (
                <span className={styles.trackThumbEmpty}>
                  {(t.title.trim()[0] ?? '•').toLocaleUpperCase('tr')}
                </span>
              )}
            </div>
            <div className={styles.trackMeta}>
              <span className={styles.trackTitle} title={t.title}>{t.title}</span>
              {t.artistName && (
                <span className={styles.trackArtist} title={t.artistName}>{t.artistName}</span>
              )}
            </div>
            <span className={styles.trackPlays}>{t.moodPlayCount}× bu anda</span>
          </li>
        ))}
      </ol>
    </>
  )
}
