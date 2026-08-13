'use client'

import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { LayoutGrid, List, Search, FolderTree, AlignJustify } from 'lucide-react'
import styles from './playlists.module.css'

export type PlaylistSortOption = 'synced_desc' | 'name_asc' | 'track_count_desc'
export type PlaylistViewMode = 'grid' | 'list'
/** Ay+yıl playlist'lerini yıl klasörlerinde grupla ('folder') veya düz göster ('flat'). */
export type PlaylistFolderMode = 'folder' | 'flat'

const SORT_OPTIONS: { value: PlaylistSortOption; label: string }[] = [
  { value: 'synced_desc', label: 'Son güncelleme' },
  { value: 'name_asc', label: 'Alfabetik' },
  { value: 'track_count_desc', label: 'Şarkı sayısı' },
]

const VIEW_STORAGE_KEY = 'rosso:playlist-view'
const FOLDER_STORAGE_KEY = 'rosso:playlist-folder'

export function readStoredViewMode(): PlaylistViewMode {
  if (typeof window === 'undefined') return 'grid'
  const stored = localStorage.getItem(VIEW_STORAGE_KEY)
  return stored === 'list' ? 'list' : 'grid'
}

export function persistViewMode(mode: PlaylistViewMode): void {
  localStorage.setItem(VIEW_STORAGE_KEY, mode)
}

/**
 * Klasör tercihi. Varsayılan 'folder' (Efendim 2026-07-26: "açık gelsin") —
 * ama toggle yalnız klasörlenebilir playlist varsa gösterilir (bkz. library).
 */
export function readStoredFolderMode(): PlaylistFolderMode {
  if (typeof window === 'undefined') return 'folder'
  const stored = localStorage.getItem(FOLDER_STORAGE_KEY)
  return stored === 'flat' ? 'flat' : 'folder'
}

export function persistFolderMode(mode: PlaylistFolderMode): void {
  localStorage.setItem(FOLDER_STORAGE_KEY, mode)
}

interface PlaylistLibraryToolbarProps {
  onSearchChange: (value: string) => void
  sort: PlaylistSortOption
  onSortChange: (value: PlaylistSortOption) => void
  viewMode: PlaylistViewMode
  onViewModeChange: (value: PlaylistViewMode) => void
  /** Klasör toggle'ı — yalnız `canFolder` true iken gösterilir. */
  folderMode: PlaylistFolderMode
  onFolderModeChange: (value: PlaylistFolderMode) => void
  canFolder: boolean
  resultCount: number
  totalCount: number
}

export function PlaylistLibraryToolbar({
  onSearchChange,
  sort,
  onSortChange,
  viewMode,
  onViewModeChange,
  folderMode,
  onFolderModeChange,
  canFolder,
  resultCount,
  totalCount,
}: PlaylistLibraryToolbarProps) {
  const [searchInput, setSearchInput] = useState('')
  const reduced = useReducedMotion()
  const indicatorTransition = reduced
    ? { duration: 0 }
    : ({ type: 'spring', stiffness: 380, damping: 34 } as const)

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

  const handleFolderChange = (mode: PlaylistFolderMode) => {
    onFolderModeChange(mode)
    persistFolderMode(mode)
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
            {viewMode === 'grid' && (
              <motion.span
                layoutId="view-toggle-indicator"
                className={styles.viewBtnIndicator}
                transition={indicatorTransition}
                aria-hidden
              />
            )}
            <span className={styles.viewBtnIcon}>
              <LayoutGrid size={18} />
            </span>
          </button>
          <button
            type="button"
            className={`${styles.viewBtn} ${viewMode === 'list' ? styles.viewBtnActive : ''}`}
            aria-pressed={viewMode === 'list'}
            aria-label="Liste görünümü"
            onClick={() => handleViewChange('list')}
          >
            {viewMode === 'list' && (
              <motion.span
                layoutId="view-toggle-indicator"
                className={styles.viewBtnIndicator}
                transition={indicatorTransition}
                aria-hidden
              />
            )}
            <span className={styles.viewBtnIcon}>
              <List size={18} />
            </span>
          </button>
        </div>

        {/* Klasör toggle — YALNIZ ay+yıl playlist'i olan kullanıcıya gösterilir.
            Klasörlenecek bir şey yoksa toggle anlamsız, hiç render edilmez. */}
        {canFolder && (
          <div className={styles.viewToggle} role="group" aria-label="Klasör modu">
            <button
              type="button"
              className={`${styles.viewBtn} ${folderMode === 'folder' ? styles.viewBtnActive : ''}`}
              aria-pressed={folderMode === 'folder'}
              aria-label="Yıl klasörleri"
              onClick={() => handleFolderChange('folder')}
            >
              {folderMode === 'folder' && (
                <motion.span
                  layoutId="folder-toggle-indicator"
                  className={styles.viewBtnIndicator}
                  transition={indicatorTransition}
                  aria-hidden
                />
              )}
              <span className={styles.viewBtnIcon}>
                <FolderTree size={18} />
              </span>
            </button>
            <button
              type="button"
              className={`${styles.viewBtn} ${folderMode === 'flat' ? styles.viewBtnActive : ''}`}
              aria-pressed={folderMode === 'flat'}
              aria-label="Düz liste"
              onClick={() => handleFolderChange('flat')}
            >
              {folderMode === 'flat' && (
                <motion.span
                  layoutId="folder-toggle-indicator"
                  className={styles.viewBtnIndicator}
                  transition={indicatorTransition}
                  aria-hidden
                />
              )}
              <span className={styles.viewBtnIcon}>
                <AlignJustify size={18} />
              </span>
            </button>
          </div>
        )}
      </div>

      {searchInput ? (
        <p className={styles.toolbarMeta} aria-live="polite">
          {resultCount} / {totalCount} playlist
        </p>
      ) : null}
    </div>
  )
}
