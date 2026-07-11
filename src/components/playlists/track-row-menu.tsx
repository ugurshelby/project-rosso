'use client'

import { useEffect, useId, useRef, useState } from 'react'
import Link from 'next/link'
import { MoreHorizontal, ExternalLink, Disc3, Mic2 } from 'lucide-react'
import { getTrackSpotifyUrl } from '@/lib/platforms'
import styles from './playlist-detail.module.css'

interface TrackRowMenuProps {
  trackId: string
  title: string
  /** Birincil sanatçı — sanatçı detayına gider. Yoksa o seçenek gizlenir. */
  artist: string | null
  spotifyId: string | null
}

/**
 * Şarkı satırı menüsü.
 *
 * ÖNCEKİ HALİNDEKİ BUG (Efendim bildirdi): her satır kendi `<details>`
 * elementiydi. Native <details>'ler birbirinden habersizdir → biri açıkken
 * başkasına tıklayınca ilki AÇIK KALIYORDU. Ayrıca menü ISRC gösteriyordu;
 * albüm/süre alanları canlıda 0/11679 dolu olduğu için genelde "ek bilgi yok"
 * yazıyordu. Kimse ISRC görmek istemez.
 *
 * Artık: tek seferde tek menü (dışarı tık + Escape kapatır), ve içerik
 * kullanıcının işine yarayan üç eylem.
 */
export function TrackRowMenu({ trackId, title, artist, spotifyId }: TrackRowMenuProps) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return

    function onPointerDown(e: MouseEvent | TouchEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus() // odağı geri ver (a11y)
      }
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('touchstart', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('touchstart', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const spotifyUrl = getTrackSpotifyUrl(spotifyId)

  return (
    <div className={styles.trackRowMenu} ref={wrapRef}>
      <button
        ref={triggerRef}
        type="button"
        className={styles.trackRowMenuTrigger}
        onClick={() => setOpen((v) => !v)}
        aria-label={`${title} — seçenekler`}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={open ? menuId : undefined}
      >
        <MoreHorizontal size={18} strokeWidth={1.75} aria-hidden />
      </button>

      {open && (
        <div className={styles.trackRowMenuPanel} role="menu" id={menuId}>
          <Link
            href={`/track/${trackId}`}
            role="menuitem"
            className={styles.trackMenuAction}
            onClick={() => setOpen(false)}
          >
            <Disc3 size={15} strokeWidth={1.75} aria-hidden />
            Şarkı detayı
          </Link>

          {artist && (
            <Link
              href={`/artist/${encodeURIComponent(artist)}`}
              role="menuitem"
              className={styles.trackMenuAction}
              onClick={() => setOpen(false)}
            >
              <Mic2 size={15} strokeWidth={1.75} aria-hidden />
              Sanatçı detayı
            </Link>
          )}

          {spotifyUrl && (
            <a
              href={spotifyUrl}
              target="_blank"
              rel="noopener noreferrer"
              role="menuitem"
              className={styles.trackMenuAction}
              onClick={() => setOpen(false)}
            >
              <ExternalLink size={15} strokeWidth={1.75} aria-hidden />
              Spotify&apos;da aç
            </a>
          )}
        </div>
      )}
    </div>
  )
}
