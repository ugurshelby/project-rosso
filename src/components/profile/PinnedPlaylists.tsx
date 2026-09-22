'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Users, ListMusic, ArrowUpRight } from 'lucide-react'
import { CoverArt } from '@/components/media/cover-art'
import { PlaylistCoverFallback } from '@/components/playlists/playlist-cover-fallback'
import { PlaylistPickerModal } from './playlist-picker-modal'
import type { FeaturedPlaylist, ProfileData } from '@/lib/profile/queries'
import styles from './PinnedPlaylist.module.css'

export interface PinnedPlaylistsProps {
  /** Target user id if fetching remotely. */
  userId?: string
  /** Explicit playlist data. If provided, skips remote fetch. */
  playlist?: FeaturedPlaylist | null
  /** Full profile data if loaded by parent. */
  profileData?: ProfileData | null
  /** Whether the viewer is the profile owner. */
  isSelf?: boolean
  showTitle?: boolean
  className?: string
}

const PLATFORM_ADI: Record<string, string> = {
  spotify: 'Spotify',
}

function PlaylistLink({
  url,
  platform,
  children,
}: {
  url: string | null
  platform: string
  children: React.ReactNode
}) {
  if (!url) return <div className={styles.playlistMeta}>{children}</div>

  const platformAdi = PLATFORM_ADI[platform] ?? 'platform'
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`${styles.playlistMeta} ${styles.playlistMetaLink}`}
      aria-label={`Open this playlist on ${platformAdi} (opens in a new tab)`}
    >
      {children}
    </a>
  )
}

/**
 * Universal PinnedPlaylists component.
 * Decoupled from active session — accepts explicit userId, playlist, or profileData.
 * Features Apple Design aesthetics, responsive fallbacks, and owner guards.
 */
export function PinnedPlaylists({
  userId,
  playlist: propPlaylist,
  profileData,
  isSelf = false,
  showTitle = true,
  className,
}: PinnedPlaylistsProps) {
  // Prop/profileData verildiyse değer RENDER'da türetilir; state yalnız
  // fetch sonucunu tutar. Eskiden prop'lar effect içinde state'e kopyalanıyordu
  // (`react-hooks/set-state-in-effect` hatası, her prop değişiminde fazladan
  // render). Fetch sonucu userId ile etiketli: kullanıcı değişince eski
  // kullanıcının verisi bir kare bile görünmez.
  const given = propPlaylist !== undefined ? propPlaylist : profileData?.featuredPlaylist
  const needsFetch = given === undefined && Boolean(userId)
  const [fetched, setFetched] = useState<{ userId: string; value: FeaturedPlaylist | null } | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const router = useRouter()

  useEffect(() => {
    if (!needsFetch || !userId) return
    let active = true
    fetch(`/api/profile/${encodeURIComponent(userId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ProfileData | null) => {
        if (active) setFetched({ userId, value: data?.featuredPlaylist ?? null })
      })
      .catch(() => {
        if (active) setFetched({ userId, value: null })
      })
    return () => {
      active = false
    }
  }, [needsFetch, userId])

  const playlist = given !== undefined ? given : fetched && fetched.userId === userId ? fetched.value : null
  const loading = needsFetch && fetched?.userId !== userId

  if (loading) {
    return (
      <div className={`${styles.card} ${className ?? ''}`} aria-busy="true">
        {showTitle && (
          <div className={styles.cardHeader}>
            <span className={styles.sectionLabel}>Playlist</span>
          </div>
        )}
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', padding: '0.75rem 0' }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 'var(--radius-lg, 10px)',
              background: 'linear-gradient(90deg, rgba(255,255,255,0.02) 25%, rgba(255,255,255,0.07) 50%, rgba(255,255,255,0.02) 75%)',
              backgroundSize: '200% 100%',
              animation: 'shimmer 1.9s ease-in-out infinite',
              flexShrink: 0,
            }}
          />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div
              style={{
                height: 16,
                width: '55%',
                borderRadius: 4,
                background: 'linear-gradient(90deg, rgba(255,255,255,0.02) 25%, rgba(255,255,255,0.07) 50%, rgba(255,255,255,0.02) 75%)',
                backgroundSize: '200% 100%',
                animation: 'shimmer 1.9s ease-in-out infinite',
              }}
            />
            <div
              style={{
                height: 12,
                width: '35%',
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

  if (!playlist) {
    return (
      <div className={`${styles.card} ${className ?? ''}`}>
        {showTitle && (
          <div className={styles.cardHeader}>
            <span className={styles.sectionLabel}>Playlist</span>
          </div>
        )}
        <div className={styles.emptyState}>
          <ListMusic size={22} strokeWidth={1.5} className={styles.emptyIcon} aria-hidden />
          <p className={styles.emptyText}>
            {isSelf
              ? 'Profilinde göstermek istediğin bir playlist seç.'
              : "User hasn't pinned any playlists yet."}
          </p>
          {isSelf && (
            <button
              type="button"
              className={styles.pickBtn}
              onClick={() => setPickerOpen(true)}
            >
              Choose playlist
            </button>
          )}
        </div>

        {isSelf && pickerOpen && (
          <PlaylistPickerModal
            onClose={() => setPickerOpen(false)}
            onSelected={() => {
              setPickerOpen(false)
              router.refresh()
            }}
          />
        )}
      </div>
    )
  }

  return (
    <div className={`${styles.card} ${className ?? ''}`}>
      {/* Card header */}
      {showTitle && (
        <div className={styles.cardHeader}>
          <span className={styles.sectionLabel}>Playlist</span>
          <div className={styles.headerActions}>
            {isSelf && (
              <button
                type="button"
                className={styles.changeLink}
                onClick={() => setPickerOpen(true)}
              >
                Change
              </button>
            )}
            <button type="button" className={styles.fansLink} disabled title="Coming soon">
              <Users size={12} aria-hidden />
              Hayranlar da seviyor
            </button>
          </div>
        </div>
      )}

      <PlaylistLink url={playlist.externalUrl} platform={playlist.platform}>
        <CoverArt
          kind="playlist"
          id={playlist.id}
          size={72}
          alt=""
          className={styles.cover}
          fallback={<PlaylistCoverFallback platform={playlist.platform} iconSize={22} />}
        />
        <div className={styles.playlistInfo}>
          <h2 className={styles.playlistName}>
            {playlist.name}
            {playlist.externalUrl && (
              <ArrowUpRight
                size={14}
                strokeWidth={2}
                className={styles.linkArrow}
                aria-hidden
              />
            )}
          </h2>
          <p className={styles.playlistDesc}>
            {playlist.tracks[0]
              ? `Personal picks, starting with "${playlist.tracks[0].title}".`
              : 'The playlist featured on this profile.'}
          </p>
          <div className={styles.playlistStats}>
            <span>{playlist.trackCount ?? playlist.tracks.length} tracks</span>
          </div>
        </div>
      </PlaylistLink>

      {/* Track list */}
      <div className={styles.trackList}>
        {playlist.tracks.slice(0, 3).map((t, i) => (
          <div key={t.id} className={styles.trackRow}>
            <span className={styles.trackRank}>{i + 1}</span>
            <CoverArt
              kind="track"
              id={t.id}
              size={32}
              alt=""
              className={styles.trackThumb}
              fallback={<ListMusic size={13} strokeWidth={1.5} />}
            />
            <div className={styles.trackMeta}>
              <span className={styles.trackName}>{t.title}</span>
              <span className={styles.trackArtist}>{t.artistName ?? '—'}</span>
            </div>
          </div>
        ))}
        {playlist.tracks.length === 0 && (
          <p className={styles.empty}>This playlist is still empty.</p>
        )}
      </div>

      {isSelf && pickerOpen && (
        <PlaylistPickerModal
          onClose={() => setPickerOpen(false)}
          onSelected={() => {
            setPickerOpen(false)
            router.refresh()
          }}
        />
      )}
    </div>
  )
}

export const PinnedPlaylist = PinnedPlaylists
