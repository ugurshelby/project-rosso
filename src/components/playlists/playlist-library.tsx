'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowLeftRight, X } from 'lucide-react'
import { PlaylistCard, type PlaylistCardData } from './playlist-card'
import { PlaylistListRow } from './playlist-list-row'
import { MigratePanel } from './migrate-panel'
import {
  PlaylistLibraryToolbar,
  readStoredViewMode,
  readStoredFolderMode,
  type PlaylistSortOption,
  type PlaylistViewMode,
  type PlaylistFolderMode,
} from './playlist-library-toolbar'
import { PlaylistYearFolders } from './playlist-year-folders'
import { hasFoldablePlaylists } from './group-by-year'
import { useIncrementalReveal } from './use-incremental-reveal'
import type { Platform } from '@rosso/shared-types'
import styles from './playlists.module.css'

interface PlaylistLibraryProps {
  playlists: PlaylistCardData[]
  connectedPlatforms: Platform[]
  canMigrate: boolean
  /**
   * Seçim modu DIŞARIDAN yönetilir (FAZ UI-4): "Seç ve taşı" düğmesi artık
   * sayfanın altındaki Araçlar bölümünde. Kütüphane yalnızca seçim ÇUBUĞUNU
   * gösterir — düğme aşağıda, çubuk yukarıda, durum tek yerde.
   */
  selecting: boolean
  onExitSelection: () => void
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
  canMigrate,
  selecting,
  onExitSelection,
}: PlaylistLibraryProps) {
  const connectedSet = useMemo(() => new Set(connectedPlatforms), [connectedPlatforms])

  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<PlaylistSortOption>('synced_desc')
  const [viewMode, setViewMode] = useState<PlaylistViewMode>('grid')
  const [folderMode, setFolderMode] = useState<PlaylistFolderMode>('folder')
  const [toolbarResetKey, setToolbarResetKey] = useState(0)

  // Toggle yalnız ay+yıl playlist'i varsa gösterilir (Efendim: klasörlenecek bir
  // şey yoksa seçenek anlamsız). Ham `playlists`'ten hesaplanır — arama filtresi
  // toggle'ın varlığını değiştirmemeli.
  const canFolder = useMemo(() => hasFoldablePlaylists(playlists), [playlists])

  // Çoklu seçim (Efendim: "5 playlist seçerim, o zaman taşı seçeneği çıkar").
  // `selecting` artık DIŞARIDAN gelir; seçilen id'ler burada kalır.
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [migrateOpen, setMigrateOpen] = useState(false)

  useEffect(() => {
    setViewMode(readStoredViewMode()) // eslint-disable-line react-hooks/set-state-in-effect
    setFolderMode(readStoredFolderMode())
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
    setSelectedIds(new Set())
    onExitSelection()
  }, [onExitSelection])

  const filtered = useMemo(() => {
    let items = playlists
    if (search) {
      const q = search.toLocaleLowerCase('tr')
      items = items.filter((p) => p.name.toLocaleLowerCase('tr').includes(q))
    }
    return sortPlaylists(items, sort)
  }, [playlists, search, sort])

  const selectedPlaylists = useMemo(
    () => playlists.filter((p) => selectedIds.has(p.id)),
    [playlists, selectedIds],
  )

  // FAZ PERF-P1: kademeli görünürlük — ilk yükte 104 kartı değil ~24'ünü
  // hydrate et, kullanıcı aşağı kaydırdıkça açılsın. TBT'nin kök nedeni buydu.
  const { count, hasMore, sentinelRef } = useIncrementalReveal({ total: filtered.length })
  const visible = useMemo(() => filtered.slice(0, count), [filtered, count])

  // Klasörlü görünüm yalnız: tercih 'folder' + klasörlenebilir playlist var +
  // arama yok + seçim modunda değil. Arama filtrelemeyi devralır; seçim modu
  // (taşıma) düz görünümde daha net. Aksi durumların hepsi mevcut düz akışa düşer.
  const useFolderView = folderMode === 'folder' && canFolder && !search && !selecting

  return (
    <>
      {/* Seçim çubuğu — YALNIZCA seçim modundayken görünür.
          "Seç ve taşı" düğmesi FAZ UI-4'te Araçlar bölümüne taşındı (Efendim:
          "playlist taşıma özelliği de aşağıdaki araçlar sectionunda aynı
          diğerleri gibi bir kart gibi görünsün"). Düğme aşağıda, ama çubuk
          burada: kullanıcı seçim yaparken sayacı ve "Taşı"yı playlist'lerin
          yanında görmeli — aşağı inip bakmak zorunda kalmamalı. */}
      {canMigrate && selecting && (
        <div className={styles.selectionBar}>
          <button type="button" className={styles.selectionExit} onClick={exitSelection}>
            <X size={16} aria-hidden />
            Vazgeç
          </button>
          <span className={styles.selectionCount}>{selectedIds.size} seçildi</span>
          <button
            type="button"
            className={styles.selectionMigrate}
            disabled={selectedIds.size === 0}
            onClick={() => setMigrateOpen(true)}
          >
            <ArrowLeftRight size={16} aria-hidden />
            Taşı
          </button>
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
        <PlaylistYearFolders
          playlists={filtered}
          viewMode={viewMode}
          connectedSet={connectedSet}
        />
      ) : viewMode === 'grid' ? (
        <>
          <div className={styles.grid} aria-label="Playlist ızgarası">
            {visible.map((p) => (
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
          {hasMore && <div ref={sentinelRef} aria-hidden className={styles.revealSentinel} />}
        </>
      ) : (
        <>
          <div className={styles.listView} aria-label="Playlist listesi" role="list">
            {visible.map((p) => (
              <div key={p.id} role="listitem">
                <PlaylistListRow
                  playlist={p}
                  hasMismatch={!connectedSet.has(p.platform as Platform)}
                />
              </div>
            ))}
          </div>
          {hasMore && <div ref={sentinelRef} aria-hidden className={styles.revealSentinel} />}
        </>
      )}

    </>
  )
}
