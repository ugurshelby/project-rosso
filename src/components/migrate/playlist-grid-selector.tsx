'use client'

import { useMemo, useState } from 'react'
import { Search, Check } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { PlaylistCoverFallback } from '@/components/playlists/playlist-cover-fallback'
import styles from './migrate.module.css'

export interface SelectablePlaylist {
  id: string
  name: string
  platform: string
  track_count: number | null
  cover_url: string | null
}

interface PlaylistGridSelectorProps {
  playlists: SelectablePlaylist[]
  selectedIds: Set<string>
  onToggle: (id: string) => void
  onToggleAll: () => void
}

/**
 * Aranabilir, kapak-görselli, çoklu-seçimli playlist grid'i (taşıma için).
 * Spotify kütüphane grid'i esinli; Rosso tasarım diline (token'lar, PlaylistCard
 * kapak stili) uygun. 100+ playlist'te arama ile daralt, karta tıklayıp seç.
 */
export function PlaylistGridSelector({
  playlists,
  selectedIds,
  onToggle,
  onToggleAll,
}: PlaylistGridSelectorProps) {
  const [query, setQuery] = useState('')
  const reducedMotion = useReducedMotion()

  const filtered = useMemo(() => {
    if (!query) return playlists
    const q = query.toLocaleLowerCase('tr')
    return playlists.filter((p) => p.name.toLocaleLowerCase('tr').includes(q))
  }, [playlists, query])

  const allSelected = playlists.length > 0 && selectedIds.size === playlists.length

  if (playlists.length === 0) {
    return (
      <div className={styles.emptyPlaylists}>
        Bu platformdan henüz playlist yüklenmemiş.
      </div>
    )
  }

  return (
    <div className={styles.selectorWrap}>
      {/* Arama + toplu seçim */}
      <div className={styles.selectorBar}>
        <div className={styles.selectorSearch}>
          <Search size={15} aria-hidden className={styles.selectorSearchIcon} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Playlist ara…"
            className={styles.selectorSearchInput}
            aria-label="Playlist ara"
          />
        </div>
        <div className={styles.selectorMeta}>
          <span className={styles.selectorCount}>
            {selectedIds.size > 0
              ? `${selectedIds.size} seçili`
              : `${filtered.length} playlist`}
          </span>
          <button type="button" className={styles.selectorSelectAll} onClick={onToggleAll}>
            {allSelected ? 'Seçimi kaldır' : 'Tümünü seç'}
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className={styles.emptyPlaylists}>Aramanızla eşleşen playlist yok.</div>
      ) : (
        <ul className={styles.selectorGrid} aria-label="Taşınacak playlist'ler">
          {filtered.map((p) => {
            const selected = selectedIds.has(p.id)
            return (
              <li key={p.id}>
                <motion.button
                  type="button"
                  onClick={() => onToggle(p.id)}
                  aria-pressed={selected}
                  aria-label={p.name}
                  className={`${styles.selectorCard} ${selected ? styles.selectorCardActive : ''}`}
                  whileHover={reducedMotion ? undefined : { y: -3 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 24 }}
                >
                  <span className={styles.selectorCover}>
                    {p.cover_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.cover_url} alt="" className={styles.selectorCoverImg} />
                    ) : (
                      <PlaylistCoverFallback platform={p.platform} iconSize={22} />
                    )}
                    <span
                      className={`${styles.selectorCheck} ${selected ? styles.selectorCheckOn : ''}`}
                      aria-hidden
                    >
                      {selected && <Check size={13} strokeWidth={3} />}
                    </span>
                  </span>
                  <span className={styles.selectorName}>{p.name}</span>
                  {p.track_count != null && (
                    <span className={styles.selectorTracks}>{p.track_count} şarkı</span>
                  )}
                </motion.button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
