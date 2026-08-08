'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { PlaylistCard, type PlaylistCardData } from './playlist-card'
import { PlaylistListRow } from './playlist-list-row'
import {
  PlaylistLibraryToolbar,
  readStoredViewMode,
  readStoredFolderMode,
  type PlaylistSortOption,
  type PlaylistViewMode,
  type PlaylistFolderMode,
} from './playlist-library-toolbar'
import { PlaylistYearFolders } from './playlist-year-folders'
import { DisconnectedPlatformNotice } from './disconnected-platform-notice'
import { hasFoldablePlaylists } from './group-by-year'
import { useIncrementalReveal } from './use-incremental-reveal'
import type { Platform } from '@rosso/shared-types'
import styles from './playlists.module.css'

interface PlaylistLibraryProps {
  playlists: PlaylistCardData[]
  connectedPlatforms: Platform[]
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

export function PlaylistLibrary({
  playlists,
  connectedPlatforms,
}: PlaylistLibraryProps) {
  const connectedSet = useMemo(() => new Set(connectedPlatforms), [connectedPlatforms])

  // Bağlantısı kopmuş platformlar — yalnız KÜTÜPHANEDE playlist'i olanlar.
  // Kullanıcının hiç kullanmadığı bir platform için "bağlantın kopmuş" demek
  // yanlış olurdu; uyarı ancak gerçekten etkilenen içerik varsa anlamlı.
  const disconnected = useMemo(() => {
    const seen = new Set<Platform>()
    for (const p of playlists) {
      const platform = p.platform as Platform
      if (!connectedSet.has(platform)) seen.add(platform)
    }
    return [...seen]
  }, [playlists, connectedSet])

  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<PlaylistSortOption>('synced_desc')
  const [viewMode, setViewMode] = useState<PlaylistViewMode>('grid')
  const [folderMode, setFolderMode] = useState<PlaylistFolderMode>('folder')
  const [toolbarResetKey, setToolbarResetKey] = useState(0)

  // Toggle yalnız ay+yıl playlist'i varsa gösterilir (Efendim: klasörlenecek bir
  // şey yoksa seçenek anlamsız). Ham `playlists`'ten hesaplanır — arama filtresi
  // toggle'ın varlığını değiştirmemeli.
  const canFolder = useMemo(() => hasFoldablePlaylists(playlists), [playlists])

  useEffect(() => {
    setViewMode(readStoredViewMode()) // eslint-disable-line react-hooks/set-state-in-effect
    setFolderMode(readStoredFolderMode())
  }, [])

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value)
  }, [])

  const filtered = useMemo(() => {
    let items = playlists
    if (search) {
      const q = search.toLocaleLowerCase('tr')
      items = items.filter((p) => p.name.toLocaleLowerCase('tr').includes(q))
    }
    return sortPlaylists(items, sort)
  }, [playlists, search, sort])

  // FAZ PERF-P1: kademeli görünürlük — ilk yükte 104 kartı değil ~24'ünü
  // hydrate et, kullanıcı aşağı kaydırdıkça açılsın. TBT'nin kök nedeni buydu.
  // `resetKey`: ızgara ↔ liste geçişinde satır yüksekliği değişir; aynı sayaçla
  // ekran ya boş kalır ya taşar. Görünüm değişince baştan açılır.
  const { count, hasMore, sentinelRef } = useIncrementalReveal({
    total: filtered.length,
    resetKey: viewMode,
  })
  const visible = useMemo(() => filtered.slice(0, count), [filtered, count])

  // Klasörlü görünüm yalnız: tercih 'folder' + klasörlenebilir playlist var +
  // arama yok. Arama filtrelemeyi devralır → düz görünüme düşer.
  const useFolderView = folderMode === 'folder' && canFolder && !search

  return (
    <>
      {disconnected.length > 0 && <DisconnectedPlatformNotice platforms={disconnected} />}

      <PlaylistLibraryToolbar
        key={toolbarResetKey}
        onSearchChange={handleSearchChange}
        sort={sort}
        onSortChange={setSort}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        folderMode={folderMode}
        onFolderModeChange={setFolderMode}
        canFolder={canFolder}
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
              setSearch('')
              setToolbarResetKey((k) => k + 1)
            }}
          >
            Aramayı temizle
          </button>
        </div>
      ) : useFolderView ? (
        /* Klasörlü görünüm — ay+yıl playlist'leri yıl klasörlerinde. Arama VEYA
           seçim modunda düz görünüme düşer (aşağıdaki dallar): arama zaten
           filtreliyor, seçim modunda gruplama etkileşimi karmaşıklaştırır. */
        <PlaylistYearFolders playlists={filtered} viewMode={viewMode} />
      ) : viewMode === 'grid' ? (
        <>
          <div className={styles.grid} aria-label="Playlist ızgarası">
            {visible.map((p) => (
              <PlaylistCard key={p.id} playlist={p} compact />
            ))}
          </div>
          {hasMore && <div ref={sentinelRef} aria-hidden className={styles.revealSentinel} />}
        </>
      ) : (
        <>
          <div className={styles.listView} aria-label="Playlist listesi" role="list">
            {visible.map((p) => (
              <div key={p.id} role="listitem">
                <PlaylistListRow playlist={p} />
              </div>
            ))}
          </div>
          {hasMore && <div ref={sentinelRef} aria-hidden className={styles.revealSentinel} />}
        </>
      )}

    </>
  )
}
