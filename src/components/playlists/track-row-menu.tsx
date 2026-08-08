'use client'

import { useMemo } from 'react'
import { MoreHorizontal, ExternalLink, Disc3, Mic2 } from 'lucide-react'
import { ActionMenu } from '@/components/ui/action-menu/action-menu'
import type { MenuAction } from '@/components/ui/action-menu/types'
import { getTrackSpotifyUrl } from '@/lib/platforms'
import styles from './playlist-detail.module.css'

interface TrackRowMenuProps {
  trackId: string
  title: string
  /** Birincil sanatçı — sanatçı detayına gider. Yoksa o seçenek gizlenir. */
  artist: string | null
  spotifyId: string | null
}

/**
 * Şarkı satırı menüsü — tek ActionMenu kaynağı; masaüstü popover, mobil sheet.
 */
export function TrackRowMenu({ trackId, title, artist, spotifyId }: TrackRowMenuProps) {
  const spotifyUrl = getTrackSpotifyUrl(spotifyId)

  const actions = useMemo<MenuAction[]>(() => {
    const items: MenuAction[] = [
      {
        id: 'track',
        label: 'Şarkı detayı',
        icon: <Disc3 size={15} strokeWidth={1.75} aria-hidden />,
        href: `/track/${trackId}`,
      },
    ]

    if (artist) {
      items.push({
        id: 'artist',
        label: 'Sanatçı detayı',
        icon: <Mic2 size={15} strokeWidth={1.75} aria-hidden />,
        href: `/artist/${encodeURIComponent(artist)}`,
      })
    }

    if (spotifyUrl) {
      items.push({
        id: 'spotify',
        label: 'Spotify\u2019da aç',
        icon: <ExternalLink size={15} strokeWidth={1.75} aria-hidden />,
        href: spotifyUrl,
        external: true,
      })
    }

    return items
  }, [artist, spotifyUrl, trackId])

  return (
    <ActionMenu
      actions={actions}
      triggerLabel={`${title} — seçenekler`}
      sheetTitle={title}
      className={styles.trackRowMenu}
      enableLongPress
    >
      {({ ref, onClick, longPressHandlers, ...aria }) => (
        <button
          ref={ref}
          type="button"
          className={styles.trackRowMenuTrigger}
          onClick={onClick}
          {...longPressHandlers}
          {...aria}
        >
          <MoreHorizontal size={18} strokeWidth={1.75} aria-hidden />
        </button>
      )}
    </ActionMenu>
  )
}
