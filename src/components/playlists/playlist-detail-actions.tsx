'use client'

import { useState } from 'react'
import { ArrowLeftRight } from 'lucide-react'
import { MigratePanel, type MigratablePlaylist } from './migrate-panel'
import type { Platform } from '@rosso/shared-types'
import styles from './playlist-detail.module.css'

interface PlaylistDetailActionsProps {
  playlist: MigratablePlaylist
  connectedPlatforms: Platform[]
}

/**
 * Playlist detayındaki "Taşı" eylemi (Efendim, 2026-07-11).
 *
 * Eskiden taşıma ayrı bir sayfaydı (/migrate) ve kütüphanenin en üstünde bir
 * tanıtım kutusu duruyordu. Efendim: "playlist detayına girdiğimde bir action
 * buton olur, ona tıklayınca paneller çıkar... sayfa içinde değil, sayfanın
 * üstüne açılan panellerde."
 */
export function PlaylistDetailActions({
  playlist,
  connectedPlatforms,
}: PlaylistDetailActionsProps) {
  const [open, setOpen] = useState(false)

  // Taşımak için, kaynak dışında en az bir bağlı platform gerekir.
  const canMigrate = connectedPlatforms.some((p) => p !== playlist.platform)
  if (!canMigrate) return null

  return (
    <>
      <button
        type="button"
        className={styles.heroActionSecondary}
        onClick={() => setOpen(true)}
        aria-label="Bu playlist'i başka platforma taşı"
      >
        <ArrowLeftRight size={18} strokeWidth={1.75} aria-hidden />
        <span className={styles.heroActionSecondaryLabel}>Taşı</span>
      </button>

      <MigratePanel
        open={open}
        onClose={() => setOpen(false)}
        playlists={[playlist]}
        connectedPlatforms={connectedPlatforms}
      />
    </>
  )
}
