'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Users, ListMusic } from 'lucide-react'
import { CoverArt } from '@/components/media/cover-art'
import { PlaylistCoverFallback } from '@/components/playlists/playlist-cover-fallback'
import { PlaylistPickerModal } from './playlist-picker-modal'
import type { FeaturedPlaylist } from '@/lib/profile/queries'
import styles from './PinnedPlaylist.module.css'

interface PinnedPlaylistProps {
  playlist: FeaturedPlaylist | null
}

export function PinnedPlaylist({ playlist }: PinnedPlaylistProps) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const router = useRouter()

  if (!playlist) {
    return (
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <span className={styles.sectionLabel}>Çalma Listesi</span>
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
            Playlist Seç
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
        <span className={styles.sectionLabel}>Çalma Listesi</span>
        <div className={styles.headerActions}>
          <button type="button" className={styles.changeLink} onClick={() => setPickerOpen(true)}>
            Değiştir
          </button>
          <button type="button" className={styles.fansLink} disabled title="Yakında">
            <Users size={12} aria-hidden />
            Hayranlar da seviyor
          </button>
        </div>
      </div>

      {/* Cover + info */}
      <div className={styles.playlistMeta}>
        <CoverArt
          kind="playlist"
          id={playlist.id}
          size={72}
          alt=""
          className={styles.cover}
          fallback={<PlaylistCoverFallback platform={playlist.platform} iconSize={22} />}
        />
        <div className={styles.playlistInfo}>
          <h2 className={styles.playlistName}>{playlist.name}</h2>
          <p className={styles.playlistDesc}>
            {playlist.tracks[0]
              ? `"${playlist.tracks[0].title}" başta olmak üzere kişisel seçkin.`
              : 'Profilinde öne çıkardığın playlist.'}
          </p>
          <div className={styles.playlistStats}>
            <span>{playlist.trackCount ?? playlist.tracks.length} şarkı</span>
          </div>
        </div>
      </div>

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
          <p className={styles.empty}>Bu playlist henüz boş.</p>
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
