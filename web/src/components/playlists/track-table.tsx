'use client'

import { useDeferredValue, useMemo, useState } from 'react'
import { IntentLink } from '@/components/ui/intent-link'
import { AnimatePresence, motion } from 'motion/react'
import { Clock, Play, Search, X } from 'lucide-react'
import { TrackThumb } from './track-thumb'
import { TrackRowMenu } from './track-row-menu'
import { TrackReorderButtons } from './track-reorder-buttons'
import { SPRING_UI } from '@/lib/motion/apple-spring'
import { useT } from '@/lib/i18n/provider'
import styles from './playlist-detail.module.css'

interface Track {
  id: string
  title: string
  artist_name: string | string[]
  isrc: string | null
  duration_ms: number | null
  album: string | null
  album_image_url?: string | null
  spotify_id?: string | null
}

interface TrackRow {
  position: number
  tracks: Track | null
  /**
   * A1 — bu şarkının listeye eklendiği tarih (Faz 4).
   * ⚠ Çoğu listede NULL: Spotify export'unda playlist URI'si yok, eşleştirme
   * ad üzerinden yapılıyor (ölçüm: 112 listenin ~30'u). Null ise sütun
   * boş kalır — "bilinmiyor" yazmayız (boş etiket gürültüdür).
   */
  addedAt?: string | null
}

/** "Nis 2024" — gün gereksiz, listeye ekleme bir ANI değil bir DÖNEM. */
function formatAdded(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
}

interface TrackTableProps {
  rows: TrackRow[]
  /** Verilirse her satıra yukarı/aşağı sıralama düğmesi eklenir — yalnız
   * gerçek Spotify playlist detayında. */
  playlistId?: string
  /** Satır çıkışlarını animasyonla göster (Mood çalışma alanı). */
  animated?: boolean
  /** 6+ parçalı listelerde istemci-içi hızlı parça/sanatçı filtresi açar. */
  searchable?: boolean
}

/** Birincil sanatçı — detay sayfası bununla açılır (RPC tracks.artists[1] kullanır). */
function primaryArtist(artist: string | string[]): string | null {
  if (Array.isArray(artist)) return artist[0] ?? null
  return artist || null
}

/** 3:42 — Spotify süre biçimi. Bilinmiyorsa boş (uydurma "0:00" yazmayız). */
function formatDuration(ms: number | null): string {
  if (!ms || ms <= 0) return ''
  const total = Math.round(ms / 1000)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

function artistLabel(artist: string | string[]): string {
  if (Array.isArray(artist)) return artist.join(', ')
  return artist
}

export function TrackTable({ rows, playlistId, animated = false, searchable = false }: TrackTableProps) {
  const { t } = useT()
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)

  const trimmedQuery = deferredQuery.trim().toLocaleLowerCase('en-US')
  const isFiltered = searchable && trimmedQuery.length > 0

  const visibleRows = useMemo(() => {
    if (!isFiltered) return rows
    return rows.filter((row) => {
      const tr = row.tracks
      if (!tr) return false
      const hay = `${tr.title} ${artistLabel(tr.artist_name)} ${tr.album ?? ''}`.toLocaleLowerCase('en-US')
      return hay.includes(trimmedQuery)
    })
  }, [rows, isFiltered, trimmedQuery])

  if (rows.length === 0) {
    return (
      <p className={styles.trackEmpty}>
        {t('playlists.trackTable.empty')}
      </p>
    )
  }

  const showFilterBar = searchable && rows.length >= 6
  const canReorder = Boolean(playlistId && !isFiltered)
  const lastIndex = visibleRows.length - 1
  const hasAlbum = rows.some((r) => r.tracks?.album)
  const hasAdded = rows.some((r) => r.addedAt)

  const rowMotionProps = animated
    ? {
      layout: true,
      initial: { opacity: 0, height: 0 },
      animate: { opacity: 1, height: 'auto' },
      exit: { opacity: 0, x: -24, height: 0, transition: { ...SPRING_UI, duration: 0.22 } },
      transition: SPRING_UI,
    }
    : undefined

  const rowElements = visibleRows.map((row, index) => {
    if (!row.tracks) return null
    const track = row.tracks
    const artist = primaryArtist(track.artist_name)
    const artistText = artistLabel(track.artist_name)
    const durationText = formatDuration(track.duration_ms)

    const rowContent = (
      <>
        <div className={styles.trackIndex}>
          <span className={styles.trackIndexNum}>{index + 1}</span>
          {track.spotify_id ? (
            <a
              href={`https://open.spotify.com/track/${track.spotify_id}`}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.trackIndexPlay}
              aria-label={t('playlists.trackTable.playOnSpotify', { title: track.title })}
            >
              <Play size={14} fill="currentColor" strokeWidth={0} aria-hidden />
            </a>
          ) : null}
        </div>

        <div className={styles.trackThumbWrap}>
          <TrackThumb
            trackId={track.id}
            src={track.album_image_url}
            title={track.title}
            artist={artistText}
          />
        </div>

        <div className={styles.trackInfo}>
          <IntentLink
            href={`/track/${track.id}`}
            className={styles.trackTitleLink}
            title={track.title}
          >
            {track.title}
          </IntentLink>
          {artist ? (
            <IntentLink
              href={`/artist/${encodeURIComponent(artist)}`}
              className={styles.trackArtistLink}
              title={artistText}
            >
              {artistText}
            </IntentLink>
          ) : (
            <span className={styles.trackArtist} title={artistText}>
              {artistText}
            </span>
          )}
        </div>

        {hasAlbum && (
          <span className={styles.trackAlbum} title={track.album ?? undefined}>
            {track.album ? (
              track.album
            ) : (
              <span className={styles.trackMetaFallback} aria-hidden="true">—</span>
            )}
          </span>
        )}

        {hasAdded && (
          <span className={styles.trackAddedAt} title={row.addedAt ? t('playlists.trackTable.addedTooltip') : undefined}>
            {row.addedAt ? (
              formatAdded(row.addedAt)
            ) : (
              <span className={styles.trackMetaFallback} aria-hidden="true">—</span>
            )}
          </span>
        )}

        <span className={styles.trackDuration}>
          {durationText || <span className={styles.trackMetaFallback} aria-hidden="true">—</span>}
        </span>

        {canReorder && playlistId && (
          <TrackReorderButtons
            playlistId={playlistId}
            position={index}
            trackTitle={track.title}
            isFirst={index === 0}
            isLast={index === lastIndex}
          />
        )}

        <TrackRowMenu
          trackId={track.id}
          title={track.title}
          artist={artist}
          spotifyId={track.spotify_id ?? null}
        />
      </>
    )

    if (animated && rowMotionProps) {
      return (
        <motion.div
          key={`${row.position}-${track.id}`}
          className={styles.trackRow}
          role="listitem"
          {...rowMotionProps}
        >
          {rowContent}
        </motion.div>
      )
    }

    return (
      <div
        key={`${row.position}-${track.id}`}
        className={styles.trackRow}
        role="listitem"
      >
        {rowContent}
      </div>
    )
  })

  return (
    <div className={styles.trackTableWrap}>
      {showFilterBar && (
        <div className={styles.trackToolbar}>
          <div className={styles.trackFilterField}>
            <Search size={15} strokeWidth={1.75} className={styles.trackFilterIcon} aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('playlists.trackTable.filterPlaceholder')}
              aria-label={t('playlists.trackTable.filterAriaLabel')}
              className={styles.trackFilterInput}
            />
            {query && (
              <button
                type="button"
                className={styles.trackFilterClear}
                onClick={() => setQuery('')}
                aria-label={t('playlists.trackTable.clearFilter')}
              >
                <X size={14} strokeWidth={2} aria-hidden />
              </button>
            )}
          </div>
          {isFiltered && (
            <span className={styles.trackFilterCount} role="status">
              {t('playlists.trackTable.filteredCount', {
                shown: visibleRows.length,
                total: rows.length,
              })}
            </span>
          )}
        </div>
      )}

      <div
        className={`${styles.trackTableBody} ${canReorder ? styles.trackTableBodyReorderable : ''}`}
        data-album={hasAlbum ? '1' : undefined}
        data-added={hasAdded ? '1' : undefined}
      >
        <div className={styles.trackHeadRow} aria-hidden>
          <span className={styles.trackHeadIndex}>#</span>
          <span className={styles.trackHeadTitle}>{t('playlists.trackTable.headerTitle')}</span>
          {hasAlbum && <span>{t('playlists.trackTable.headerAlbum')}</span>}
          {hasAdded && (
            <span className={styles.trackHeadAdded}>{t('playlists.trackTable.headerAdded')}</span>
          )}
          <span className={styles.trackHeadDuration}>
            <Clock size={14} strokeWidth={1.75} />
          </span>
          {canReorder && <span />}
          <span />
        </div>

        {visibleRows.length === 0 ? (
          <div className={styles.trackFilterEmpty} role="status">
            <p className={styles.trackFilterEmptyText}>{t('playlists.trackTable.noFilterMatches')}</p>
            <button
              type="button"
              className={styles.trackFilterResetBtn}
              onClick={() => setQuery('')}
            >
              {t('playlists.trackTable.clearFilter')}
            </button>
          </div>
        ) : (
          <div
            className={styles.trackRows}
            data-animated={animated ? '1' : undefined}
            role="list"
            aria-label={t('playlists.trackTable.tracksAriaLabel')}
          >
            {animated ? <AnimatePresence initial={false}>{rowElements}</AnimatePresence> : rowElements}
          </div>
        )}
      </div>
    </div>
  )
}
