'use client'

import { useCallback, useState } from 'react'
import { PlaylistLibrary } from './playlist-library'
import { PlaylistToolsSection } from './playlist-tools-section'
import { MigrationQueuePanel } from './migration-queue-panel'
import type { PlaylistCardData } from './playlist-card'
import type { Platform } from '@rosso/shared-types'

interface PlaylistWorkspaceProps {
  playlists: PlaylistCardData[]
  connectedPlatforms: Platform[]
  canMigrate: boolean
  autoPlaylistEnabled: boolean
  activeSyncRules: number
}

/**
 * Kütüphane + Araçlar sarmalayıcısı.
 *
 * Sıra (2026-07-18, Efendim revizyonu): "Araçlar sayfanın en altında kaldığı
 * için yeterince görünür değil" — Hero → Araçlar → Playlist arama/kontrol →
 * Playlist listesi. Önceki sıra (FAZ UI-4) araçları en alta koymuştu; bu artık
 * tersine çevrildi. Seçim ÇUBUĞU (sayaç + "Taşı") hâlâ PlaylistLibrary içinde
 * kalır — playlist'lerin yanında görünmesi gerekiyor, Araçlar'ın konumundan
 * bağımsız. İki bileşen aynı `selecting` durumunu paylaşmak zorunda — sayfa
 * bir sunucu bileşeni olduğu için durumu burada tutuyoruz.
 */
export function PlaylistWorkspace({
  playlists,
  connectedPlatforms,
  canMigrate,
  autoPlaylistEnabled,
  activeSyncRules,
}: PlaylistWorkspaceProps) {
  const [selecting, setSelecting] = useState(false)

  const startSelection = useCallback(() => setSelecting(true), [])
  const exitSelection = useCallback(() => setSelecting(false), [])

  return (
    <>
      <PlaylistToolsSection
        connectedPlatforms={connectedPlatforms}
        autoPlaylistEnabled={autoPlaylistEnabled}
        activeSyncRules={activeSyncRules}
        canMigrate={canMigrate}
        onStartMigration={startSelection}
        selecting={selecting}
      />

      {/* Bekleyen taşıma varsa görünür; boşsa hiç render edilmez. */}
      <MigrationQueuePanel />

      <PlaylistLibrary
        playlists={playlists}
        connectedPlatforms={connectedPlatforms}
        canMigrate={canMigrate}
        selecting={selecting}
        onExitSelection={exitSelection}
      />
    </>
  )
}
