'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { AlertTriangle, Check } from 'lucide-react'
import { PlaylistCoverFallback } from './playlist-cover-fallback'
import { CoverArt } from '@/components/media/cover-art'
import { motion, useReducedMotion } from 'motion/react'
import { platformConfig } from '@/lib/platforms'
import type { Platform } from '@rosso/shared-types'
import styles from './playlists.module.css'

/**
 * Dokunmatik cihazlarda ilk tap sonrası :hover/whileHover durumu bir sonraki
 * tap'e kadar "yapışık" kalabilir. Gerçek fare desteği olmayan cihazlarda
 * hover animasyonunu tamamen devre dışı bırakıyoruz.
 */
function useHoverCapable(): boolean {
  const [hoverCapable, setHoverCapable] = useState(false)
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)')
    // eslint-disable-next-line react-hooks/set-state-in-effect -- SSR'da window yok, client'ta ilk değeri senkronize etmek gerekli
    setHoverCapable(mq.matches)
    const onChange = (e: MediaQueryListEvent) => setHoverCapable(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return hoverCapable
}

export interface PlaylistCardData {
  id: string
  name: string
  platform: string
  track_count: number | null
  cover_url: string | null
  synced_at: string | null
}

function formatLastSync(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleString('tr-TR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

function PlatformMicroLogo({ platform }: { platform: string }) {
  const config = platformConfig[platform as Platform]
  if (!config) return null
  return (
    <span
      className={styles.platformMicro}
      style={{ background: config.color }}
      title={config.label}
      aria-label={config.label}
    />
  )
}

interface PlaylistCardProps {
  playlist: PlaylistCardData
  hasMismatch?: boolean
  /** Yoğun grid modu — daha kompakt kart */
  compact?: boolean
  /** Çoklu seçim modu açık mı? Açıkken kart NAVİGASYON YAPMAZ, seçer. */
  selecting?: boolean
  selected?: boolean
  onSelect?: (id: string) => void
}

export function PlaylistCard({
  playlist,
  hasMismatch,
  compact,
  selecting = false,
  selected = false,
  onSelect,
}: PlaylistCardProps) {
  const reducedMotion = useReducedMotion()
  const hoverCapable = useHoverCapable()
  const enableHover = hoverCapable && !reducedMotion

  const cardClass = [
    styles.card,
    compact ? styles.cardCompact : '',
    selected ? styles.cardSelected : '',
  ]
    .filter(Boolean)
    .join(' ')

  // Kartın iç içeriği — link ve buton sarmalayıcıları arasında paylaşılır.
  const body = (
    <>
      <motion.div
        className={styles.cover}
        whileHover={enableHover && !selecting ? { scale: 1.04 } : undefined}
        transition={{ type: 'spring', stiffness: 380, damping: 24 }}
        style={{ overflow: 'hidden' }}
      >
        {playlist.cover_url ? (
          // P0 (2026-07-24): lazy + async. Lighthouse'ta /playlists 3 MB görsel
          // yüklüyordu (204 kapak hepsi birden) çünkü bu düz <img>'de lazy yoktu
          // — CoverArt'ın IntersectionObserver'ı yalnız cover_url YOKken devreye
          // giriyordu. Liste öğesi (hero değil) → ekran dışı kapaklar ertelenir.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={playlist.cover_url}
            alt=""
            className={styles.coverImg}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <CoverArt
            kind="playlist"
            id={playlist.id}
            // size=300: kapak ızgarada ~180-260px'e uzuyor. Küçük boyut istemek
            // bulanık kapak demek (hero'da yaşadığımız hata).
            size={300}
            alt=""
            className={styles.coverArtFill}
            fallback={<PlaylistCoverFallback platform={playlist.platform} iconSize={28} />}
          />
        )}

        {/* Seçim işareti — yalnız seçim modunda */}
        {selecting && (
          <span
            className={`${styles.selectMark} ${selected ? styles.selectMarkOn : ''}`}
            aria-hidden
          >
            {selected && <Check size={14} strokeWidth={3} />}
          </span>
        )}

        <div className={styles.coverPlatformLogo}>
          <PlatformMicroLogo platform={playlist.platform} />
        </div>
      </motion.div>

      <div className={styles.cardBody}>
        <p className={styles.cardName}>{playlist.name}</p>
        <div className={styles.cardMeta}>
          {playlist.track_count != null && (
            <span className={styles.cardTrackCount}>{playlist.track_count} şarkı</span>
          )}
          {!compact && playlist.synced_at && (
            <span className={styles.cardSyncedAt}>Son güncelleme: {formatLastSync(playlist.synced_at)}</span>
          )}
        </div>
      </div>
    </>
  )

  return (
    /* Kart artık kutu değil (Spotify düzeni) → yükselme/gölge animasyonu kalktı.
       Hover geri bildirimi: kart zemini belirir (CSS) + kapak hafifçe yakınlaşır. */
    <motion.div
      transition={{ type: 'spring', stiffness: 380, damping: 24 }}
      style={{ position: 'relative', minWidth: 0 }}
    >
      {hasMismatch && !selecting && (
        <div
          className={styles.mismatchBadge}
          title="Bu platform bağlı değil — sync etkinleştirmek için Veri sayfasına git"
          role="img"
          aria-label="Platform bağlantısı eksik"
        >
          <AlertTriangle size={11} />
        </div>
      )}

      {/* Seçim modunda kart bir BUTON'dur — tıklayınca playlist'e gitmez, seçer.
          Link bırakıp preventDefault etmek klavye/orta-tık ile yine gezinmeye
          izin verirdi; rol değişince davranış da net değişmeli. */}
      {selecting ? (
        <button
          type="button"
          className={cardClass}
          onClick={() => onSelect?.(playlist.id)}
          aria-pressed={selected}
          aria-label={playlist.name}
        >
          {body}
        </button>
      ) : (
        <Link href={`/playlists/${playlist.id}`} className={cardClass} aria-label={playlist.name}>
          {body}
        </Link>
      )}
    </motion.div>
  )
}
