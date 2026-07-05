'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowLeftRight, ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { PlaylistCard, type PlaylistCardData } from './playlist-card'
import { PlaylistListRow } from './playlist-list-row'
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

  useEffect(() => {
    setViewMode(readStoredViewMode()) // eslint-disable-line react-hooks/set-state-in-effect
  }, [])

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value)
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

  return (
    <>
      {/* Platformlar arası taşı — belirgin yönlendirme (kendi sayfası: /migrate) */}
      <Link
        href={canMigrate ? '/migrate' : '/data'}
        className={styles.migrateCta}
        aria-label="Platformlar arası playlist taşı"
      >
        <span className={styles.migrateCtaIcon} aria-hidden>
          <ArrowLeftRight size={18} strokeWidth={1.5} />
        </span>
        <span className={styles.migrateCtaText}>
          <span className={styles.migrateCtaTitle}>Platformlar arası taşı</span>
          <span className={styles.migrateCtaSub}>
            {canMigrate
              ? "Playlist'lerini bir platformdan diğerine taşı"
              : 'Taşımak için en az iki platform bağla'}
          </span>
        </span>
        <ChevronRight size={18} className={styles.migrateCtaChevron} aria-hidden />
      </Link>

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
