'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowLeftRight, X, CheckSquare } from 'lucide-react'
import { PlaylistCard, type PlaylistCardData } from './playlist-card'
import { PlaylistListRow } from './playlist-list-row'
import { MigratePanel } from './migrate-panel'
import {
  PlaylistLibraryToolbar,
  readStoredViewMode,
  type PlatformFilter,
  type PlaylistSortOption,
  type PlaylistViewMode,
} from './playlist-library-toolbar'
import type { Platform } from '@/types/database'
import styles from './playlists.module.css'

interface PlaylistLibraryProps {
  playlists: PlaylistCardData[]
  connectedPlatforms: Platform[]
  canMigrate: boolean
}

function sortPlaylists(items: PlaylistCardData[], sort: PlaylistSortOption): PlaylistCardData[] {
  const copy = [...items]
  switch (sort) {
    case 'name_asc':
      return copy.sort((a, b) => a.name.localeCompare(b.name, 'tr'))
    case 'track_count_desc':
      return copy.sort((a, b) => (b.track_count ?? 0) - (a.track_count ?? 0))
    case 'synced_desc':
    default:
      return copy.sort((a, b) => {
        const aTime = a.synced_at ? new Date(a.synced_at).getTime() : 0
        const bTime = b.synced_at ? new Date(b.synced_at).getTime() : 0
        if (bTime !== aTime) return bTime - aTime
        return a.name.localeCompare(b.name, 'tr')
      })
  }
}

export function PlaylistLibrary({ playlists, connectedPlatforms, canMigrate }: PlaylistLibraryProps) {
  const connectedSet = useMemo(() => new Set(connectedPlatforms), [connectedPlatforms])

  const [platformFilter, setPlatformFilter] = useState<PlatformFilter>('all')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<PlaylistSortOption>('synced_desc')
  const [viewMode, setViewMode] = useState<PlaylistViewMode>('grid')
  const [toolbarResetKey, setToolbarResetKey] = useState(0)

  // Çoklu seçim (Efendim: "5 playlist seçerim, o zaman taşı seçeneği çıkar").
  const [selecting, setSelecting] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [migrateOpen, setMigrateOpen] = useState(false)

  useEffect(() => {
    setViewMode(readStoredViewMode()) // eslint-disable-line react-hooks/set-state-in-effect
  }, [])

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value)
  }, [])

  const toggleSelected = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const exitSelection = useCallback(() => {
    setSelecting(false)
    setSelectedIds(new Set())
  }, [])

  const filtered = useMemo(() => {
    let items = playlists
    if (platformFilter !== 'all') {
      items = items.filter((p) => p.platform === platformFilter)
    }
    if (search) {
      const q = search.toLocaleLowerCase('tr')
      items = items.filter((p) => p.name.toLocaleLowerCase('tr').includes(q))
    }
    return sortPlaylists(items, sort)
  }, [playlists, platformFilter, search, sort])

  const selectedPlaylists = useMemo(
    () => playlists.filter((p) => selectedIds.has(p.id)),
    [playlists, selectedIds],
  )

  return (
    <>
      {/* Seçim çubuğu — eski "Platformlar arası taşı" tanıtım kutusunun yerine.
          Efendim: "yerleşimi en üstte olmamalı, playlistler ile karışık duruyor."
          Taşıma artık bir EYLEM: seç → taşı. */}
      {canMigrate && (
        <div className={styles.selectionBar}>
          {selecting ? (
            <>
              <button type="button" className={styles.selectionExit} onClick={exitSelection}>
                <X size={16} aria-hidden />
                Vazgeç
              </button>
              <span className={styles.selectionCount}>
                {selectedIds.size} seçildi
              </span>
              <button
                type="button"
                className={styles.selectionMigrate}
                disabled={selectedIds.size === 0}
                onClick={() => setMigrateOpen(true)}
              >
                <ArrowLeftRight size={16} aria-hidden />
                Taşı
              </button>
            </>
          ) : (
            <button
              type="button"
              className={styles.selectionStart}
              onClick={() => setSelecting(true)}
            >
              <CheckSquare size={16} aria-hidden />
              Seç ve taşı
            </button>
          )}
        </div>
      )}

      <MigratePanel
        open={migrateOpen}
        onClose={() => {
          setMigrateOpen(false)
          exitSelection()
        }}
        playlists={selectedPlaylists.map((p) => ({
          id: p.id,
          name: p.name,
          platform: p.platform,
          track_count: p.track_count,
        }))}
        connectedPlatforms={connectedPlatforms}
      />

      <PlaylistLibraryToolbar
        key={toolbarResetKey}
        platformFilter={platformFilter}
        onPlatformFilterChange={setPlatformFilter}
        onSearchChange={handleSearchChange}
        sort={sort}
        onSortChange={setSort}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        resultCount={filtered.length}
        totalCount={playlists.length}
      />

      {filtered.length === 0 ? (
        <div className={styles.filterEmpty} role="status">
          <p className={styles.filterEmptyText}>Aramanızla eşleşen playlist bulunamadı.</p>
          <button
            type="button"
            className={styles.filterEmptyReset}
            onClick={() => {
              setPlatformFilter('all')
              setSearch('')
              setToolbarResetKey((k) => k + 1)
            }}
          >
            Filtreleri temizle
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className={styles.grid} aria-label="Playlist ızgarası">
          {filtered.map((p) => (
            <PlaylistCard
              key={p.id}
              playlist={p}
              hasMismatch={!connectedSet.has(p.platform as Platform)}
              compact
              selecting={selecting}
              selected={selectedIds.has(p.id)}
              onSelect={toggleSelected}
            />
          ))}
        </div>
      ) : (
        <div className={styles.listView} aria-label="Playlist listesi" role="list">
          {filtered.map((p) => (
            <div key={p.id} role="listitem">
              <PlaylistListRow
                playlist={p}
                hasMismatch={!connectedSet.has(p.platform as Platform)}
              />
            </div>
          ))}
        </div>
      )}

    </>
  )
}
