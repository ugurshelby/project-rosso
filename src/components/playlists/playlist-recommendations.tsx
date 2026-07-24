'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { Disc3, RefreshCw, Loader2 } from 'lucide-react'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { CoverArt } from '@/components/media/cover-art'
import type { PlaylistRecommendation } from '@/lib/playlists/recommendations'
import { refreshPlaylistRecommendations } from '@/lib/playlists/recommendations-action'
import styles from './playlist-recommendations.module.css'

/**
 * FAZ 7 (B21) — "Sana göre buraya ait" bento bölümü.
 *
 * Spotify'ın "You might also like" grid'inin Rosso karşılığı. İki öneri türü
 * (v1.1, 2026-07-18): 'loved' = kullanıcının zaten dinlediği, bu listenin tür
 * DNA'sına uyan şarkılar; 'artist_discovery' = sevdiği sanatçıların henüz
 * keşfetmediği şarkıları (katalog-sınırlı v1, migration 0114).
 *
 * Değişiklik (Efendim, 2026-07-11): kartlara kapak görseli eklendi (CoverArt
 * runtime proxy — `tracks`'te URL tutulmaz, ToS gereği çalışma anında çekilir).
 * Kart artık Spotify'a değil, şarkı DETAY sayfasına götürür.
 * Değişiklik (Efendim, 2026-07-18): 6→5 kart + Refresh butonu.
 */

interface Props {
  playlistId: string
  recommendations: PlaylistRecommendation[]
}

const REASON_LABEL: Record<PlaylistRecommendation['reason'], string> = {
  loved: 'zaten seviyorsun',
  artist_discovery: 'keşfet',
}

export function PlaylistRecommendations({ playlistId, recommendations: initial }: Props) {
  const [items, setItems] = useState(initial)
  const [pending, startTransition] = useTransition()
  const reduced = usePrefersReducedMotion()

  function handleRefresh() {
    startTransition(async () => {
      const next = await refreshPlaylistRecommendations(
        playlistId,
        items.map((r) => r.trackId),
      )
      if (next.length > 0) setItems(next)
    })
  }

  // Dürüstlük ilkesi: öneri yoksa bölüm HİÇ render edilmez.
  if (items.length === 0) return null

  return (
    <section className={styles.section} aria-labelledby="reco-title">
      <div className={styles.header}>
        <div>
          <h2 id="reco-title" className={styles.title}>
            Sana göre buraya ait
          </h2>
          <p className={styles.subtitle}>Zaten sevdiğin ve keşfedebileceğin, bu listede olmayan şarkılar</p>
        </div>
        <button
          type="button"
          className={styles.refreshBtn}
          onClick={handleRefresh}
          disabled={pending}
          aria-busy={pending}
          aria-label="Önerileri yenile"
        >
          {pending ? (
            reduced ? (
              <RefreshCw size={15} strokeWidth={1.75} aria-hidden />
            ) : (
              <Loader2 size={15} strokeWidth={1.75} className={styles.spin} aria-hidden />
            )
          ) : (
            <RefreshCw size={15} strokeWidth={1.75} aria-hidden />
          )}
          Yenile
        </button>
      </div>

      <div className={styles.grid}>
        {items.map((rec) => {
          const artist = rec.artists[0] ?? 'Bilinmeyen sanatçı'

          return (
            <Link
              key={rec.trackId}
              className={styles.card}
              href={`/track/${rec.trackId}`}
              aria-label={`${rec.title} — ${artist}`}
            >
              <div className={styles.cardArt}>
                <CoverArt
                  kind="track"
                  id={rec.trackId}
                  size={112}
                  alt=""
                  fallback={<Disc3 size={18} strokeWidth={1.5} />}
                />
              </div>

              <span className={styles.trackTitle} title={rec.title}>
                {rec.title}
              </span>
              <span className={styles.artist} title={artist}>
                {artist}
              </span>
              <div className={styles.meta}>
                {rec.genres.slice(0, 2).map((g) => (
                  <span key={g} className={styles.genre}>
                    {g}
                  </span>
                ))}
                <span className={rec.reason === 'artist_discovery' ? styles.discoveryTag : styles.plays}>
                  {rec.reason === 'artist_discovery'
                    ? REASON_LABEL.artist_discovery
                    : `${rec.playCount.toLocaleString('tr-TR')} kez dinledin`}
                </span>
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
