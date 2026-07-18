'use client'

import { useEffect, useState } from 'react'
import { LayoutGrid, List, Search } from 'lucide-react'
import styles from './playlists.module.css'

export type PlaylistSortOption = 'synced_desc' | 'name_asc' | 'track_count_desc'
export type PlaylistViewMode = 'grid' | 'list'

const SORT_OPTIONS: { value: PlaylistSortOption; label: string }[] = [
  { value: 'synced_desc', label: 'Son güncelleme' },
  { value: 'name_asc', label: 'Alfabetik' },
  { value: 'track_count_desc', label: 'Şarkı sayısı' },
]

const VIEW_STORAGE_KEY = 'rosso:playlist-view'

export function readStoredViewMode(): PlaylistViewMode {
  if (typeof window === 'undefined') return 'grid'
  const stored = localStorage.getItem(VIEW_STORAGE_KEY)
  return stored === 'list' ? 'list' : 'grid'
}

export function persistViewMode(mode: PlaylistViewMode): void {
  localStorage.setItem(VIEW_STORAGE_KEY, mode)
}

interface PlaylistLibraryToolbarProps {
  onSearchChange: (value: string) => void
  sort: PlaylistSortOption
  onSortChange: (value: PlaylistSortOption) => void
  viewMode: PlaylistViewMode
  onViewModeChange: (value: PlaylistViewMode) => void
  resultCount: number
  totalCount: number
}

export function PlaylistLibraryToolbar({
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
    <div className={styles.libraryToolbar} role="toolbar" aria-label="Çalma listesi araçları">
      {/* Platform filtresi kaldırıldı (2026-07-18, Efendim revizyonu: "bu
          seviyede gerekli değil, platform renkleri/buton tasarımı genel
          tasarım dilini zayıflatıyordu"). */}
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

      {searchInput ? (
        <p className={styles.toolbarMeta} aria-live="polite">
          {resultCount} / {totalCount} playlist
        </p>
      ) : null}
    </div>
  )
}
