import Link from 'next/link'
import { Disc3 } from 'lucide-react'
import { CoverArt } from '@/components/media/cover-art'
import type { PlaylistRecommendation } from '@/lib/playlists/recommendations'
import styles from './playlist-recommendations.module.css'

/**
 * FAZ 7 (B21) — "Sana göre buraya ait" bento bölümü.
 *
 * Spotify'ın "You might also like" grid'inin Rosso karşılığı. Fark: keşfetmediğin
 * şarkıyı önermiyoruz — bunlar kullanıcının ZATEN dinlediği, bu listenin tür
 * DNA'sına uyan ama listede olmayan şarkılar.
 *
 * Değişiklik (Efendim, 2026-07-11): kartlara kapak görseli eklendi (CoverArt
 * runtime proxy — `tracks`'te URL tutulmaz, ToS gereği çalışma anında çekilir).
 * Kart artık Spotify'a değil, şarkı DETAY sayfasına götürür.
 */

interface Props {
  recommendations: PlaylistRecommendation[]
}

export function PlaylistRecommendations({ recommendations }: Props) {
  // Dürüstlük ilkesi: öneri yoksa bölüm HİÇ render edilmez.
  if (recommendations.length === 0) return null

  return (
    <section className={styles.section} aria-labelledby="reco-title">
      <div className={styles.header}>
        <h2 id="reco-title" className={styles.title}>
          Sana göre buraya ait
        </h2>
        <p className={styles.subtitle}>Zaten sevdiğin, bu listede olmayan şarkılar</p>
      </div>

      <div className={styles.grid}>
        {recommendations.map((rec) => {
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
                <span className={styles.plays}>
                  {rec.playCount.toLocaleString('tr-TR')} kez dinledin
                </span>
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
