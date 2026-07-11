import type { PlaylistRecommendation } from '@/lib/playlists/recommendations'
import styles from './playlist-recommendations.module.css'

/**
 * FAZ 7 (B21) — "Sana göre buraya ait" bento bölümü.
 *
 * Spotify'ın Album/Playlist ekranındaki "You might also like" grid'inin Rosso
 * karşılığı. Fark: biz keşfetmediğin şarkıyı önermiyoruz — bunlar kullanıcının
 * ZATEN dinlediği, bu listenin tür DNA'sına uyan ama listede olmayan şarkılar.
 *
 * Kapak görseli kullanmıyoruz: `tracks` tablosunda şarkı görseli yok. Uydurma/
 * placeholder görsel koymak yerine tipografi merkezli kart — şarkı ve sanatçı
 * öne çıkar, tür rozetleri bağlamı verir.
 */

interface Props {
  recommendations: PlaylistRecommendation[]
}

export function PlaylistRecommendations({ recommendations }: Props) {
  // Dürüstlük ilkesi: öneri yoksa bölüm HİÇ render edilmez.
  // Boş bir "öneri yok" kutusu göstermek, olmayan bir şeye yer ayırmaktır.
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
          const href = rec.spotifyId
            ? `https://open.spotify.com/track/${rec.spotifyId}`
            : null

          const body = (
            <>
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
            </>
          )

          return href ? (
            <a
              key={rec.trackId}
              className={styles.card}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${rec.title} — ${artist}, Spotify'da aç`}
            >
              {body}
            </a>
          ) : (
            <div key={rec.trackId} className={styles.card}>
              {body}
            </div>
          )
        })}
      </div>
    </section>
  )
}
