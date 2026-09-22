'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Music2, Sparkles } from 'lucide-react'
import type { Favorite, ProfileData } from '@/lib/profile/queries'
import { CoverArt } from '@/components/media/cover-art'
import styles from './TopArtistCard.module.css'

export interface HighlightsWidgetProps {
  /** Target user id if fetching remotely. */
  userId?: string
  /** Explicit top artist favorite. */
  topArtist?: Favorite | null
  /** Explicit top song favorite. */
  topSong?: Favorite | null
  /** Full profile data if loaded by parent. */
  profileData?: ProfileData | null
  showTitle?: boolean
  className?: string
}

function formatMinutes(minutes: number | undefined): string | null {
  if (!minutes || minutes <= 0) return null
  if (minutes < 60) return `${minutes}m`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}

/**
 * Universal HighlightsWidget component.
 * Decoupled from active session — accepts explicit userId, topArtist/topSong, or profileData.
 * Highlights the user's top artist and song with Apple Design styling.
 */
export function HighlightsWidget({
  userId,
  topArtist: propArtist,
  topSong: propSong,
  profileData,
  showTitle = false,
  className,
}: HighlightsWidgetProps) {
  // Prop/profileData verildiyse değer RENDER'da türetilir; state yalnız
  // fetch sonucunu tutar. Eskiden prop'lar effect içinde state'e kopyalanıyordu
  // (`react-hooks/set-state-in-effect` hatası, her prop değişiminde fazladan
  // render). Fetch sonucu userId ile etiketli: kullanıcı değişince eski
  // kullanıcının verisi bir kare bile görünmez.
  type Cift = { artist: Favorite | null; song: Favorite | null }
  const fav = profileData?.favorites
  const propVar = propArtist !== undefined || propSong !== undefined
  const given: Cift | undefined = propVar
    ? {
        artist: propArtist !== undefined ? propArtist : fav?.topArtist ?? null,
        song: propSong !== undefined ? propSong : fav?.topSong ?? null,
      }
    : fav
      ? { artist: fav.topArtist, song: fav.topSong }
      : undefined
  const needsFetch = given === undefined && Boolean(userId)
  const [fetched, setFetched] = useState<{ userId: string; value: Cift | null } | null>(null)

  useEffect(() => {
    if (!needsFetch || !userId) return
    let active = true
    fetch(`/api/profile/${encodeURIComponent(userId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ProfileData | null) => {
        if (active) setFetched({ userId, value: { artist: data?.favorites?.topArtist ?? null, song: data?.favorites?.topSong ?? null } })
      })
      .catch(() => {
        if (active) setFetched({ userId, value: null })
      })
    return () => {
      active = false
    }
  }, [needsFetch, userId])

  const cift = given ?? (fetched && fetched.userId === userId ? fetched.value : null)
  const topArtist = cift?.artist ?? null
  const topSong = cift?.song ?? null
  const loading = needsFetch && fetched?.userId !== userId

  if (loading) {
    return (
      <div className={`${styles.card} ${className ?? ''}`} aria-busy="true">
        {showTitle && (
          <span className={styles.label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Sparkles size={13} aria-hidden /> Highlights
          </span>
        )}
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', padding: '0.5rem 0' }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: '9999px',
              background: 'linear-gradient(90deg, rgba(255,255,255,0.02) 25%, rgba(255,255,255,0.07) 50%, rgba(255,255,255,0.02) 75%)',
              backgroundSize: '200% 100%',
              animation: 'shimmer 1.9s ease-in-out infinite',
              flexShrink: 0,
            }}
          />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <div
              style={{
                height: 14,
                width: '50%',
                borderRadius: 4,
                background: 'linear-gradient(90deg, rgba(255,255,255,0.02) 25%, rgba(255,255,255,0.07) 50%, rgba(255,255,255,0.02) 75%)',
                backgroundSize: '200% 100%',
                animation: 'shimmer 1.9s ease-in-out infinite',
              }}
            />
            <div
              style={{
                height: 11,
                width: '30%',
                borderRadius: 4,
                background: 'linear-gradient(90deg, rgba(255,255,255,0.02) 25%, rgba(255,255,255,0.07) 50%, rgba(255,255,255,0.02) 75%)',
                backgroundSize: '200% 100%',
                animation: 'shimmer 1.9s ease-in-out infinite',
              }}
            />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={`${styles.card} ${className ?? ''}`}>
      {showTitle && (
        <span className={styles.label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Sparkles size={13} aria-hidden /> Highlights
        </span>
      )}

      {topArtist ? (
        <div className={styles.artistBlock}>
          <CoverArt
            kind="artist"
            id={topArtist.label}
            size={48}
            rounded
            alt=""
            className={styles.artistAvatar}
            fallback={<Music2 size={18} strokeWidth={1.5} aria-hidden />}
          />
          <div className={styles.artistMeta}>
            <p className={styles.artistName}>
              <Link
                href={`/artist/${encodeURIComponent(topArtist.label)}`}
                prefetch={false}
                className="entity-link"
              >
                {topArtist.label}
              </Link>
            </p>
            <p className={styles.artistSub}>
              {topArtist.sublabel ?? 'Top Artist'}
              {formatMinutes(topArtist.minutesPlayed) && ` · ${formatMinutes(topArtist.minutesPlayed)}`}
            </p>
          </div>
        </div>
      ) : !topSong ? (
        <p className={styles.empty}>No highlights recorded yet.</p>
      ) : null}

      {topSong && (
        <div className={styles.songRow}>
          <CoverArt
            kind="track"
            id={topSong.trackId ?? topSong.label}
            size={36}
            rounded
            alt=""
            className={styles.songArt}
            fallback={<Music2 size={14} strokeWidth={1.5} aria-hidden />}
          />
          <div className={styles.songMeta}>
            <p className={styles.songName}>
              {topSong.trackId ? (
                <Link
                  href={`/track/${topSong.trackId}`}
                  prefetch={false}
                  className="entity-link"
                >
                  {topSong.label}
                </Link>
              ) : (
                topSong.label
              )}
            </p>
            <p className={styles.songSub}>
              {topSong.sublabel && (
                <Link
                  href={`/artist/${encodeURIComponent(topSong.sublabel)}`}
                  prefetch={false}
                  className="entity-link"
                >
                  {topSong.sublabel}
                </Link>
              )}
              {formatMinutes(topSong.minutesPlayed) && ` · ${formatMinutes(topSong.minutesPlayed)}`}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

export const TopArtistCard = HighlightsWidget
