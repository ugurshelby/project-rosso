'use client'

import { useState } from 'react'
import { motion } from 'motion/react'
import styles from './TopTracksCard.module.css'

interface TrackRow {
  rank: number
  trackName: string
  artistName: string | null
  playCount?: number
}

interface ArtistRow {
  rank: number
  artistName: string
  playCount: number
}

interface TopTracksCardProps {
  tracks: TrackRow[]
  artists: ArtistRow[]
}

type Tab = 'tracks' | 'artists'

const THUMB_GRADIENTS = [
  'linear-gradient(135deg, #7C3AED 0%, #4F46E5 100%)',
  'linear-gradient(135deg, #F59E0B 0%, #EF4444 100%)',
  'linear-gradient(135deg, #10B981 0%, #3B82F6 100%)',
  'linear-gradient(135deg, #F472B6 0%, #9333EA 100%)',
  'linear-gradient(135deg, #34D399 0%, #FBBF24 100%)',
]

export function TopTracksCard({ tracks, artists }: TopTracksCardProps) {
  const [tab, setTab] = useState<Tab>('tracks')

  const items = tab === 'tracks'
    ? tracks.slice(0, 5)
    : artists.slice(0, 5).map((a) => ({
        rank: a.rank,
        trackName: a.artistName,
        artistName: `${a.playCount.toLocaleString('tr-TR')} çalma`,
        playCount: a.playCount,
      }))

  return (
    <div className={styles.card}>
      {/* Header + toggle */}
      <div className={styles.cardHeader}>
        <span className={styles.sectionLabel}>En İyi</span>
        <div className={styles.toggle} role="tablist">
          {(['tracks', 'artists'] as Tab[]).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`${styles.toggleBtn} ${tab === t ? styles.active : ''}`}
            >
              {tab === t && (
                <motion.span
                  layoutId="top-tracks-indicator"
                  className={styles.indicator}
                  transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                  aria-hidden
                />
              )}
              <span className={styles.toggleLabel}>
                {t === 'tracks' ? 'Şarkılar' : 'Sanatçılar'}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className={styles.list}>
        {items.length === 0 ? (
          <p className={styles.empty}>Henüz veri yok.</p>
        ) : (
          items.map((item, i) => (
            <div key={`${tab}-${item.rank}`} className={styles.row}>
              <span className={styles.rank}>0{i + 1}</span>
              <div
                className={styles.thumb}
                style={{ background: THUMB_GRADIENTS[i % THUMB_GRADIENTS.length] }}
                aria-hidden
              />
              <div className={styles.meta}>
                <span className={styles.name}>{item.trackName}</span>
                <span className={styles.sub}>{item.artistName ?? '—'}</span>
              </div>
              {item.playCount != null && tab === 'artists' && (
                <span className={styles.count}>
                  {item.playCount.toLocaleString('tr-TR')}
                </span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}
