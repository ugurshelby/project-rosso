'use client'

import { useEffect, useState } from 'react'
import { LayoutGrid, List, Search } from 'lucide-react'
import { platformConfig } from '@/lib/platforms'
import type { Platform } from '@/types/database'
import styles from './playlists.module.css'

export type PlaylistSortOption = 'synced_desc' | 'name_asc' | 'track_count_desc'
export type PlaylistViewMode = 'grid' | 'list'
export type PlatformFilter = 'all' | Platform

const SORT_OPTIONS: { value: PlaylistSortOption; label: string }[] = [
  { value: 'synced_desc', label: 'Son güncelleme' },
  { value: 'name_asc', label: 'Alfabetik' },
  { value: 'track_count_desc', label: 'Şarkı sayısı' },
]

const VIEW_STORAGE_KEY = 'rosso:playlist-view'

const PLATFORMS: Platform[] = ['spotify', 'yt_music', 'apple_music']

export function readStoredViewMode(): PlaylistViewMode {
  if (typeof window === 'undefined') return 'grid'
  const stored = localStorage.getItem(VIEW_STORAGE_KEY)
  return stored === 'list' ? 'list' : 'grid'
}

export function persistViewMode(mode: PlaylistViewMode): void {
  localStorage.setItem(VIEW_STORAGE_KEY, mode)
}

interface PlaylistLibraryToolbarProps {
  platformFilter: PlatformFilter
  onPlatformFilterChange: (value: PlatformFilter) => void
  onSearchChange: (value: string) => void
  sort: PlaylistSortOption
  onSortChange: (value: PlaylistSortOption) => void
  viewMode: PlaylistViewMode
  onViewModeChange: (value: PlaylistViewMode) => void
  resultCount: number
  totalCount: number
}

export function PlaylistLibraryToolbar({
  platformFilter,
  onPlatformFilterChange,
  onSearchChange,
  sort,
  onSortChange,
  viewMode,
  onViewModeChange,
  resultCount,
  totalCount,
}: PlaylistLibraryToolbarProps) {
  const [searchInput, setSearchInput] = useState('')

  useEffect(() => {
    const timer = window.setTimeout(() => {
      onSearchChange(searchInput.trim())
    }, 200)
    return () => window.clearTimeout(timer)
  }, [searchInput, onSearchChange])

  const handleViewChange = (mode: PlaylistViewMode) => {
    onViewModeChange(mode)
    persistViewMode(mode)
  }

  return (
    <div className={styles.libraryToolbar} role="toolbar" aria-label="Playlist kütüphane araçları">
      <div className={styles.toolbarChips} role="group" aria-label="Platform filtresi">
        <button
          type="button"
          className={`${styles.filterChip} ${platformFilter === 'all' ? styles.filterChipActive : ''}`}
          aria-pressed={platformFilter === 'all'}
          onClick={() => onPlatformFilterChange('all')}
        >
          Tümü
        </button>
        {PLATFORMS.map((platform) => {
          const config = platformConfig[platform]
          const active = platformFilter === platform
          return (
            <button
              key={platform}
              type="button"
              className={`${styles.filterChip} ${active ? styles.filterChipActive : ''}`}
              aria-pressed={active}
              onClick={() => onPlatformFilterChange(platform)}
            >
              <span
                className={styles.filterChipDot}
                style={{ background: config.color }}
                aria-hidden
              />
              {config.label}
            </button>
          )
        })}
      </div>

      <div className={styles.toolbarControls}>
        <label className={styles.searchField}>
          <Search size={16} className={styles.searchIcon} aria-hidden />
          <input
            type="search"
            className={styles.searchInput}
            placeholder="Playlist ara…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            aria-label="Playlist ara"
          />
        </label>

        <label className={styles.sortField}>
          <span className={styles.sortLabel}>Sırala</span>
          <select
            className={styles.sortSelect}
            value={sort}
            onChange={(e) => onSortChange(e.target.value as PlaylistSortOption)}
            aria-label="Sıralama"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <div className={styles.viewToggle} role="group" aria-label="Görünüm modu">
          <button
            type="button"
            className={`${styles.viewBtn} ${viewMode === 'grid' ? styles.viewBtnActive : ''}`}
            aria-pressed={viewMode === 'grid'}
            aria-label="Izgara görünümü"
            onClick={() => handleViewChange('grid')}
          >
            <LayoutGrid size={18} />
          </button>
          <button
            type="button"
            className={`${styles.viewBtn} ${viewMode === 'list' ? styles.viewBtnActive : ''}`}
            aria-pressed={viewMode === 'list'}
            aria-label="Liste görünümü"
            onClick={() => handleViewChange('list')}
          >
            <List size={18} />
          </button>
        </div>
      </div>

      {searchInput || platformFilter !== 'all' ? (
        <p className={styles.toolbarMeta} aria-live="polite">
          {resultCount} / {totalCount} playlist
        </p>
      ) : null}
    </div>
  )
}
