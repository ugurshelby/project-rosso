'use client'

import { IntentLink } from '@/components/ui/intent-link'
import { AnimatePresence, motion } from 'motion/react'
import { TrackThumb } from './track-thumb'
import { TrackRowMenu } from './track-row-menu'
import { TrackReorderButtons } from './track-reorder-buttons'
import { SPRING_UI } from '@/lib/motion/apple-spring'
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
   * gerçek Spotify playlist detayında (mood workspace'te reorder yok,
   * mood'un `playlists` tablosunda kaydı yok, taşınacak bir Spotify
   * playlist'i olarak var değil). */
  playlistId?: string
  /**
   * Satır çıkışlarını (ör. mood çalışma alanında "çıkar" tıklaması)
   * animasyonla göster — `AnimatePresence` + kayma/solma. Varsayılan false:
   * playlist detay/albüm gibi satır sayısı değişmeyen yerlerde gereksiz
   * render maliyeti eklenmez (2026-09-16, Efendim: "çıkarma deneyimi
   * arttırılmalı").
   */
  animated?: boolean
}

/** Birincil sanatçı — detay sayfası bununla açılır (RPC tracks.artists[1] kullanır). */
function primaryArtist(artist: string | string[]): string | null {
  if (Array.isArray(artist)) return artist[0] ?? null
  return artist || null
}

function artistLabel(artist: string | string[]): string {
  if (Array.isArray(artist)) return artist.join(', ')
  return artist
}

export function TrackTable({ rows, playlistId, animated = false }: TrackTableProps) {
  if (rows.length === 0) {
    return (
      <p className={styles.trackEmpty}>
        Bu playlist&apos;te henüz şarkı yok.
      </p>
    )
  }

  const lastIndex = rows.length - 1

  // Yalnız `animated` iken exit/layout animasyonu uygulanır; kapalıyken
  // motion.div sıradan bir div gibi davranır (fazladan görsel davranış yok).
  const rowMotionProps = animated
    ? {
        layout: true,
        initial: { opacity: 0, height: 0 },
        animate: { opacity: 1, height: 'auto' },
        exit: { opacity: 0, x: -24, height: 0, transition: { ...SPRING_UI, duration: 0.22 } },
        transition: SPRING_UI,
      }
    : {}

  const rowElements = rows.map((row, index) => {
          if (!row.tracks) return null
          const t = row.tracks
          const artist = primaryArtist(t.artist_name)

          return (
            <motion.div
              key={`${row.position}-${t.id}`}
              className={styles.trackRow}
              role="listitem"
              {...rowMotionProps}
            >
              <div className={styles.trackThumbWrap}>
                <TrackThumb trackId={t.id} title={t.title} artist={artistLabel(t.artist_name)} />
              </div>

              <div className={styles.trackInfo}>
                {/* Şarkı ve sanatçı adları artık detay sayfalarına götürür.
                    Albüm adı LINK DEĞİL — tracks.album canlıda 0/11679 dolu,
                    albüm sayfası boş çıkardı. */}
                <IntentLink href={`/track/${t.id}`} className={styles.trackTitleLink}>
                  {t.title}
                </IntentLink>
                {artist ? (
                  <IntentLink
                    href={`/artist/${encodeURIComponent(artist)}`}
                    className={styles.trackArtistLink}
                  >
                    {artistLabel(t.artist_name)}
                  </IntentLink>
                ) : (
                  <span className={styles.trackArtist}>{artistLabel(t.artist_name)}</span>
                )}
              </div>

              {/* A1 — eklenme tarihi. Yoksa hiç basılmaz (boş etiket yazmayız). */}
              {row.addedAt && (
                <span className={styles.trackAddedAt} title="Listeye eklendi">
                  {formatAdded(row.addedAt)}
                </span>
              )}

              {playlistId && (
                <TrackReorderButtons
                  playlistId={playlistId}
                  position={index}
                  trackTitle={t.title}
                  isFirst={index === 0}
                  isLast={index === lastIndex}
                />
              )}

              <TrackRowMenu
                trackId={t.id}
                title={t.title}
                artist={artist}
                spotifyId={t.spotify_id ?? null}
              />
            </motion.div>
          )
        })

  return (
    <div className={styles.trackTableWrap}>
      <div
        className={playlistId ? `${styles.trackTableBody} ${styles.trackTableBodyReorderable}` : styles.trackTableBody}
        role="list"
        aria-label="Playlist tracks"
      >
        {animated ? <AnimatePresence initial={false}>{rowElements}</AnimatePresence> : rowElements}
      </div>
    </div>
  )
}
