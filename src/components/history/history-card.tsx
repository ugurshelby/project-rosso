'use client'

import Link from 'next/link'
import type { HistorySort } from '@/lib/analytics/history'
import { formatMinutes, formatPlays, initialOf } from './history-format'
import styles from './history.module.css'

interface HistoryCardProps {
  rank: number
  title: string
  subtitle?: string | null
  imageUrl: string | null
  shape: 'square' | 'circle'
  sort: HistorySort
  totalMs: number
  playCount: number
  /** Varsa kart tıklanınca gidilecek detay rotası. Albümde detay yok → undefined. */
  href?: string
}

export function HistoryCard({
  rank,
  title,
  subtitle,
  imageUrl,
  shape,
  sort,
  totalMs,
  playCount,
  href,
}: HistoryCardProps) {
  const stat = sort === 'count' ? formatPlays(playCount) : formatMinutes(totalMs)

  const cover = (
    <div
      className={`${styles.cover} ${shape === 'circle' ? styles.coverCircle : ''}`}
      data-placeholder={imageUrl ? undefined : ''}
    >
      {imageUrl ? (
        // Katalog görselleri harici host (Spotify/Storage) — next/image yerine
        // düz img: bu görseller değişken host'lu ve zaten optimize (kapak boyutu).
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl} alt="" loading="lazy" className={styles.coverImg} />
      ) : (
        <span className={styles.coverInitial} aria-hidden>
          {initialOf(title)}
        </span>
      )}
      <span className={styles.rank}>{rank}</span>
    </div>
  )

  const body = (
    <>
      {cover}
      <div className={styles.meta}>
        <span className={styles.cardTitle} title={title}>
          {title}
        </span>
        {subtitle ? (
          <span className={styles.cardSubtitle} title={subtitle}>
            {subtitle}
          </span>
        ) : null}
        <span className={styles.cardStat}>{stat}</span>
      </div>
    </>
  )

  return (
    <li className={styles.card}>
      {href ? (
        <Link href={href} className={styles.cardLink}>
          {body}
        </Link>
      ) : (
        <div className={styles.cardLink}>{body}</div>
      )}
    </li>
  )
}
