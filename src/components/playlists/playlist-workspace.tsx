'use client'

import { PlaylistLibrary } from './playlist-library'
import { PlaylistToolsSection } from './playlist-tools-section'
import type { PlaylistCardData } from './playlist-card'
import type { Platform } from '@rosso/shared-types'

interface PlaylistWorkspaceProps {
  playlists: PlaylistCardData[]
  connectedPlatforms: Platform[]
  autoPlaylistEnabled: boolean
  activeSyncRules: number
}

/**
 * Kütüphane + Araçlar sarmalayıcısı.
 *
 * Sıra (2026-07-18, Efendim revizyonu): Hero → Araçlar → Playlist listesi.
 * (2026-07-28 plan 07: taşıma kaldırıldı → seçim modu + MigrationQueuePanel
 * çıkarıldı, Rosso saf Spotify.)
 */
export function PlaylistWorkspace({
  playlists,
  connectedPlatforms,
  autoPlaylistEnabled,
  activeSyncRules,
}: PlaylistWorkspaceProps) {
  return (
    <>
      <PlaylistToolsSection
        connectedPlatforms={connectedPlatforms}
        autoPlaylistEnabled={autoPlaylistEnabled}
        activeSyncRules={activeSyncRules}
      />

      <PlaylistLibrary
        playlists={playlists}
        connectedPlatforms={connectedPlatforms}
      />
    </>
  )
}
