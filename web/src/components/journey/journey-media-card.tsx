'use client'

import { memo, type CSSProperties } from 'react'
import { useCoverPalette } from '@/hooks/use-cover-palette'
import { sizedUrl } from '@/lib/images/sized-url'
import { JourneyArtwork } from './journey-artwork'
import styles from './journey-media-card.module.css'

export interface JourneyMediaCardProps {
  /** Kart türü: track/album 1:1 kare, artist 1:1 tam daire maske ile sunulur. */
  kind: 'track' | 'artist' | 'album'
  id: string
  imageUrl?: string | null
  eyebrow: string
  title: string
  /** Şarkı ve albüm için sanatçı adı; sanatçı için isteğe bağlı yıl/bağlam. */
  subtitle?: string
  /** Cam hap (pill) içinde dinlenme sayısı veya yıl aralığı. */
  statPill?: string
  /** Cam hiyerarşisi: 3 = yıl kahramanı / lider (01+04+06), 2 = odak kart (01+05+07). */
  tier?: 2 | 3
  /** Yatay geniş vurgu modu (masaüstünde yılın kahraman kartı). */
  featured?: boolean
  priority?: boolean
  size?: number
  className?: string
}

/**
 * Journey Spotify Özet Kartı — Ambient Color Bleed & Physical Optical Glass.
 *
 * Kurallar:
 * - Kaynak 1:1 görsel ASLA kırpılmaz (`JourneyArtwork` contain invariant).
 * - `track` ve `album` 1:1 kare kalır; altından dominant renk sisli biçimde
 *   koyu cam gövdeye eriyerek yayılır.
 * - `artist` 1:1 tam daire kalır; çevresinde dominant renkli yumuşak hale ve
 *   cam kırılımı taşır.
 * - Metin yalnızca gerçek ölçüm ve kimliktir (şarkı+sanatçı / sanatçı / albüm+sanatçı).
 */
export const JourneyMediaCard = memo(function JourneyMediaCard({
  kind,
  id,
  imageUrl,
  eyebrow,
  title,
  subtitle,
  statPill,
  tier = 2,
  featured = false,
  priority = false,
  size = 480,
  className = '',
}: JourneyMediaCardProps) {
  const resolvedBleedUrl = imageUrl ? sizedUrl(imageUrl, 300) : null
  const palette = useCoverPalette(resolvedBleedUrl)
  const isArtist = kind === 'artist'

  const cardStyle = {
    ...(palette.dominant ? { '--card-tint': palette.dominant } : {}),
    ...(palette.muted ? { '--card-tint-muted': palette.muted } : {}),
  } as CSSProperties

  return (
    <figure
      className={`${styles.card} ${tier === 3 ? styles.tier3 : styles.tier2} ${featured ? styles.featured : ''} ${isArtist ? styles.isArtist : ''} ${className}`}
      style={cardStyle}
      data-tier={tier}
      data-kind={kind}
    >
      {/* Katman 1: Görselden sızan yüksek blur'lu sisli renk yayılımı */}
      <div
        className={styles.bgAmbient}
        style={resolvedBleedUrl ? { backgroundImage: `url("${resolvedBleedUrl}")` } : undefined}
        aria-hidden
      />

      {/* Katman 2: Koyu zeminle uyumlu okunabilirlik sisi (Effect 05 — Gradient Overlay) */}
      <div className={styles.mistWash} aria-hidden />

      {/* Katman 3: 1:1 kırpılmamış ana görsel sahnesi */}
      <div className={styles.artStage}>
        <div className={isArtist ? styles.artistHalo : styles.coverBloom} aria-hidden />
        <div className={styles.artFrame}>
          <JourneyArtwork
            kind={isArtist ? 'artist' : 'track'}
            shape={isArtist ? 'circle' : 'square'}
            id={id}
            src={imageUrl}
            size={size}
            priority={priority}
            alt={subtitle ? `${subtitle} — ${title}` : title}
            fallbackTitle={title}
            fallbackSubtitle={subtitle}
          />
        </div>
      </div>

      {/* Katman 4: Frosted Glass Pill etiketler ve temiz hiyerarşik tipografi */}
      <figcaption className={styles.meta}>
        <span className={styles.eyebrowPill}>{eyebrow}</span>
        <span className={styles.title} title={title}>
          {title}
        </span>
        {subtitle ? (
          <span className={styles.subtitle} title={subtitle}>
            {subtitle}
          </span>
        ) : null}
        {statPill ? <span className={styles.statPill}>{statPill}</span> : null}
      </figcaption>
    </figure>
  )
})
