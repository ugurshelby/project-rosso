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
 * Kütüphane + Araçlar sarmalayıcısı (FAZ UI-4, 2026-07-12).
 *
 * NEDEN VAR: "Seç ve taşı" düğmesi sayfanın ALTINDAKİ Araçlar bölümüne indi,
 * ama seçim ÇUBUĞU (sayaç + "Taşı") playlist'lerin yanında, YUKARIDA kalmalı.
 * İki bileşen aynı `selecting` durumunu paylaşmak zorunda — sayfa bir sunucu
 * bileşeni olduğu için durumu burada tutuyoruz.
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
      <PlaylistLibrary
        playlists={playlists}
        connectedPlatforms={connectedPlatforms}
        canMigrate={canMigrate}
        selecting={selecting}
        onExitSelection={exitSelection}
      />

      {/* Bekleyen taşıma varsa görünür; boşsa hiç render edilmez. */}
      <MigrationQueuePanel />

      <PlaylistToolsSection
        connectedPlatforms={connectedPlatforms}
        autoPlaylistEnabled={autoPlaylistEnabled}
        activeSyncRules={activeSyncRules}
        canMigrate={canMigrate}
        onStartMigration={startSelection}
        selecting={selecting}
      />
    </>
  )
}
