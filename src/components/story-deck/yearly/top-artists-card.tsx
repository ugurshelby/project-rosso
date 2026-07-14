import { Mic2 } from 'lucide-react'
import { CoverArt } from '@/components/media/cover-art'
import { GenreGeometryField } from '../genre-geometry-field'
import styles from '../story-deck.module.css'
import type { RecapTopArtist } from '@/lib/recap/read'

interface TopArtistsCardProps {
  periodLabel: string
  topArtists: RecapTopArtist[]
  dominantGenre: string | null
  index: number
  total: number
}

/** Yıllık Recap Kart 5 — Top Artists (spec §B.5). */
export function TopArtistsCard({ periodLabel, topArtists, dominantGenre, index, total }: TopArtistsCardProps) {
  const artists = topArtists.slice(0, 5)

  return (
    <div className={styles.cardShell}>
      <GenreGeometryField genre={dominantGenre} variant="top" />
      <div className={styles.cardContent}>
        <div className={styles.topGrid}>
          <span className={styles.tag}>{periodLabel.toUpperCase()} · YILIN SANATÇILARI</span>

          <div className={styles.artistBentoRow} style={{ marginTop: 'var(--space-6)' }}>
            {artists.slice(0, 3).map((artist) => (
              <div className={`${styles.artistBento} ${styles.glass}`} key={artist.rank}>
                <div className={styles.artistAvatar}>
                  <CoverArt
                    kind="artist"
                    id={artist.name ?? ''}
                    size={52}
                    alt=""
                    className={styles.artistAvatarImg}
                    fallback={<Mic2 size={16} strokeWidth={1.5} color="#fff" />}
                  />
                </div>
                <span className={styles.artistRank}>{String(artist.rank).padStart(2, '0')}</span>
                <span className={styles.artistName}>{artist.name ?? '—'}</span>
              </div>
            ))}
          </div>

          {artists.length > 3 && (
            <ul className={styles.topSongsRest}>
              {artists.slice(3, 5).map((a) => (
                <li key={a.rank} className={styles.topSongsRestRow}>
                  <span className={styles.topSongsRestRank}>{String(a.rank).padStart(2, '0')}</span>
                  <span className={styles.topSongsRestTitle}>{a.name ?? '—'}</span>
                </li>
              ))}
            </ul>
          )}

          <div className={styles.cardFooter}>
            <span className={styles.rossoMark}>ROSSO</span>
            <span className={styles.srcBadge}>
              {String(index + 1).padStart(2, '0')}/{String(total).padStart(2, '0')}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
