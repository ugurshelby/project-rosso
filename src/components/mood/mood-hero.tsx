'use client'

import { useState } from 'react'
import { Plus, Check, Loader2 } from 'lucide-react'
import type { MoodKey } from '@/lib/analytics/mood'
import { MoodCover } from './mood-cover'
import styles from './mood.module.css'

interface MoodHeroProps {
  moodKey: MoodKey
  title: string
  tagline: string
  /** Mood atmosfer rengi (--mood-tint). Hero'yu kendi renginde yıkar. */
  tint: string
  trackCount: number
}

type AddState = 'idle' | 'loading' | 'done' | 'error'

/**
 * Mood detay hero — sinematik vitrin. Playlist detay hero'suyla aynı ROL
 * (kapak + başlık + eylem) ama mood'un kendi cazibesi: ÜRETİLMİŞ SVG kapak +
 * mood renginden beslenen atmosfer. "Spotify'a ekle" gerçek bir pill buton
 * (eski hata: 48px yuvarlak ikon dairesine metin sıkışıp "potify ekle" olmuştu).
 */
export function MoodHero({ moodKey, title, tagline, tint, trackCount }: MoodHeroProps) {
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

  const isDone = addState === 'done'
  const isBusy = addState === 'loading'

  return (
    <header
      className={styles.hero}
      style={{ ['--mood-tint' as string]: tint }}
    >
      <div className={styles.heroCover}>
        <MoodCover moodKey={moodKey} size={240} />
      </div>

      <div className={styles.heroBody}>
        <p className={styles.heroEyebrow}>ROSSO · AN</p>
        <h1 className={styles.heroTitle}>{title}</h1>
        <p className={styles.heroTagline}>{tagline}</p>
        <p className={styles.heroCount}>{trackCount} şarkı · senin verinden</p>

        <div className={styles.actionStrip}>
          <button
            type="button"
            className={`${styles.addButton} ${isDone ? styles.addButtonDone : ''}`}
            onClick={addToSpotify}
            disabled={isBusy || isDone || trackCount === 0}
          >
            {isBusy ? (
              <Loader2 size={18} className={styles.spin} aria-hidden />
            ) : isDone ? (
              <Check size={18} aria-hidden />
            ) : (
              <Plus size={18} aria-hidden />
            )}
            {isDone ? 'Spotify’a eklendi' : 'Spotify’a ekle'}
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
      </div>
    </header>
  )
}
