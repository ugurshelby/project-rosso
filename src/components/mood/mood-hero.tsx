'use client'

import { useState } from 'react'
import { Plus, Check, Loader2 } from 'lucide-react'
import type { MoodKey } from '@/lib/analytics/mood'
import styles from '@/components/playlists/playlist-detail.module.css'
import moodStyles from './mood.module.css'

interface MoodHeroProps {
  moodKey: MoodKey
  emoji: string
  title: string
  tagline: string
  coverUrl: string | null
  trackCount: number
}

type AddState = 'idle' | 'loading' | 'done' | 'error'

/**
 * Mood detay hero — playlist DETAY hero'suyla BİREBİR aynı görsel yapı
 * (playlist-detail.module.css class'ları). Fark: eylem şeridinde sync/taşı
 * yerine "Spotify'a ekle" (mood'un kalıcı playlist'i yok, kullanıcı üretir).
 */
export function MoodHero({ moodKey, emoji, title, tagline, coverUrl, trackCount }: MoodHeroProps) {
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

  const contextLine = `${emoji} ${tagline}`

  return (
    <header className={styles.hero}>
      <div className={styles.heroCoverFull}>
        {coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={coverUrl} alt="" className={styles.heroCoverImg} />
        ) : (
          <div className={moodStyles.heroCoverEmpty} aria-hidden>
            <span className={moodStyles.heroCoverEmojiBig}>{emoji}</span>
          </div>
        )}
        <div className={styles.heroOverlay}>
          <h1 className={styles.heroTitle}>{title}</h1>
          <p className={styles.heroContext}>
            {trackCount} şarkı · {contextLine}
          </p>
        </div>
      </div>

      <div className={styles.heroActionStrip}>
        <div className={styles.heroActionsLeft}>
          <button
            type="button"
            className={styles.heroActionPrimary}
            onClick={addToSpotify}
            disabled={addState === 'loading' || addState === 'done' || trackCount === 0}
          >
            {addState === 'loading' ? (
              <Loader2 size={18} className={moodStyles.spin} aria-hidden />
            ) : addState === 'done' ? (
              <Check size={18} aria-hidden />
            ) : (
              <Plus size={18} aria-hidden />
            )}
            {addState === 'done' ? 'Eklendi' : "Spotify'a ekle"}
          </button>
          {message && (
            <span
              className={addState === 'error' ? moodStyles.actionMsgError : moodStyles.actionMsg}
              role="status"
            >
              {message}
            </span>
          )}
        </div>
      </div>
    </header>
  )
}
