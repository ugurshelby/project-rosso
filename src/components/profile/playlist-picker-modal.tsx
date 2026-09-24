'use client'

import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Search, X, Check } from 'lucide-react'
import { CoverArt } from '@/components/media/cover-art'
import { PlaylistCoverFallback } from '@/components/playlists/playlist-cover-fallback'
import { isAbortError } from '@/lib/fetch/is-abort-error'
import { useAbortableEffect } from '@/lib/hooks/use-abortable-effect'
import styles from './playlist-picker-modal.module.css'

interface PickerPlaylist {
  id: string
  name: string
  platform: string
  track_count: number | null
  cover_url: string | null
}

interface PlaylistPickerModalProps {
  onClose: () => void
  onSelected: (playlistId: string) => void
}

/**
 * Profilde sabitlenecek playlist için tek-seçimli arama modalı.
 * Seçim `/api/profile/featured-playlist` ile kalıcı hale getirilir (çağıran taraf).
 */
export function PlaylistPickerModal({ onClose, onSelected }: PlaylistPickerModalProps) {
  const [playlists, setPlaylists] = useState<PickerPlaylist[] | null>(null)
  const [query, setQuery] = useState('')
  const [saving, setSaving] = useState<string | null>(null)

  useAbortableEffect((signal) => {
    void (async () => {
      try {
        const res = await fetch('/api/playlists', { signal })
        const data = (await res.json()) as { playlists?: PickerPlaylist[] }
        setPlaylists(data.playlists ?? [])
      } catch (error) {
        if (isAbortError(error)) return
        setPlaylists([])
      }
    })()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const filtered = useMemo(() => {
    if (!playlists) return []
    if (!query) return playlists
    const q = query.toLocaleLowerCase('tr')
    return playlists.filter((p) => p.name.toLocaleLowerCase('tr').includes(q))
  }, [playlists, query])

  async function handlePick(id: string) {
    setSaving(id)
    try {
      const res = await fetch('/api/profile/featured-playlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playlistId: id }),
      })
      if (res.ok) onSelected(id)
    } finally {
      setSaving(null)
    }
  }

  if (typeof document === 'undefined') return null

  return createPortal(
    <div className={styles.overlay} onClick={onClose} role="presentation">
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-label="Choose playlist"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.header}>
          <h2 className={styles.title}>Show on profile</h2>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Kapat">
            <X size={16} />
          </button>
        </div>

        <div className={styles.searchBar}>
          <Search size={14} aria-hidden />
          <input name="playlistSearch"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search playlists…"
            className={styles.searchInput}
            aria-label="Search playlists"
            autoFocus
          />
        </div>

        <div className={styles.list}>
          {playlists === null ? (
            <p className={styles.status}>Loading…</p>
          ) : filtered.length === 0 ? (
            <p className={styles.status}>
              {playlists.length === 0 ? 'No playlists yet.' : 'No playlists match your search.'}
            </p>
          ) : (
            filtered.map((p) => (
              <button
                key={p.id}
                type="button"
                className={styles.row}
                onClick={() => handlePick(p.id)}
                disabled={saving !== null}
              >
                <span className={styles.rowCover}>
                  {p.cover_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.cover_url} alt="" className={styles.rowCoverImg} />
                  ) : (
                    <CoverArt
                      kind="playlist"
                      id={p.id}
                      size={40}
                      alt=""
                      fallback={<PlaylistCoverFallback platform={p.platform} iconSize={16} />}
                    />
                  )}
                </span>
                <span className={styles.rowInfo}>
                  <span className={styles.rowName}>{p.name}</span>
                  {p.track_count != null && (
                    <span className={styles.rowMeta}>{p.track_count} tracks</span>
                  )}
                </span>
                {saving === p.id && <Check size={15} className={styles.rowSaving} />}
              </button>
            ))
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
