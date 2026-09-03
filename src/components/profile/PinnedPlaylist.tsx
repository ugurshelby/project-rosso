'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Users, ListMusic, ArrowUpRight } from 'lucide-react'
import { CoverArt } from '@/components/media/cover-art'
import { PlaylistCoverFallback } from '@/components/playlists/playlist-cover-fallback'
import { PlaylistPickerModal } from './playlist-picker-modal'
import type { FeaturedPlaylist } from '@/lib/profile/queries'
import styles from './PinnedPlaylist.module.css'

interface PinnedPlaylistProps {
  playlist: FeaturedPlaylist | null
}

const PLATFORM_ADI: Record<string, string> = {
  spotify: 'Spotify',
}

/**
 * Kapak + ad bloğunu saran bağlantı. URL yoksa aynı yerleşimi bozmadan düz
 * `<div>` döner — böylece "bağlantı var/yok" kart düzenini değiştirmez.
 */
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
      // Ekran okuyucu "yeni sekmede açılır" bilgisini almalı; ok simgesi
      // aria-hidden olduğu için bunu metne taşıyoruz.
      aria-label={`Open this playlist on ${platformAdi} (opens in a new tab)`}
    >
      {children}
    </a>
  )
}

export function PinnedPlaylist({ playlist }: PinnedPlaylistProps) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const router = useRouter()

  if (!playlist) {
    return (
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <span className={styles.sectionLabel}>Playlist</span>
        </div>
        <div className={styles.emptyState}>
          <ListMusic size={22} strokeWidth={1.5} className={styles.emptyIcon} aria-hidden />
          <p className={styles.emptyText}>
            Profilinde göstermek istediğin bir playlist seç.
          </p>
          <button
            type="button"
            className={styles.pickBtn}
            onClick={() => setPickerOpen(true)}
          >
            Choose playlist
          </button>
        </div>

        {pickerOpen && (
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
    <div className={styles.card}>
      {/* Card header */}
      <div className={styles.cardHeader}>
        <span className={styles.sectionLabel}>Playlist</span>
        <div className={styles.headerActions}>
          <button type="button" className={styles.changeLink} onClick={() => setPickerOpen(true)}>
            Change
          </button>
          <button type="button" className={styles.fansLink} disabled title="Coming soon">
            <Users size={12} aria-hidden />
            Hayranlar da seviyor
          </button>
        </div>
      </div>

      {/* Cover + info.
          Ziyaretçi profilden doğrudan playlist'e gidebilsin diye kapak + ad
          tek bir bağlantı (Efendim, 2026-07-21). Liste gizliyse platform kendi
          erişim uyarısını gösterir — bizim işimiz doğru adrese götürmek.
          platform_id yoksa (elle üretilmiş liste) bağlantı yerine düz metin. */}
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
              : 'The playlist you featured on your profile.'}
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

      {pickerOpen && (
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
