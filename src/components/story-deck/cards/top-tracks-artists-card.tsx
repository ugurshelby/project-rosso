import { Disc3, Mic2 } from 'lucide-react'
import { CoverArt } from '@/components/media/cover-art'
import { GenreGeometryField } from '../genre-geometry-field'
import styles from '../story-deck.module.css'
import type { RecapTopTrack, RecapTopArtist } from '@/lib/recap/read'

interface TopTracksArtistsCardProps {
  periodLabel: string
  topTracks: RecapTopTrack[]
  topArtists: RecapTopArtist[]
  dominantGenre: string | null
  index: number
  total: number
}

/**
 * Kart 03 — Top Şarkı + Sanatçı (redesign, Efendim onayı 2026-07-11).
 * Üstte hero (büyük cover + en çok çalınan şarkı), altta compact top-3 sanatçı listesi.
 * Gerçek cover art/artist avatar `<CoverArt>` ile (FAZ IMG proxy, `/api/images/*`).
 */
export function TopTracksArtistsCard({
  periodLabel,
  topTracks,
  topArtists,
  dominantGenre,
  index,
  total,
}: TopTracksArtistsCardProps) {
  const heroTrack = topTracks[0]
  const restArtists = topArtists.slice(0, 3)

  return (
    <div className={styles.cardShell}>
      <GenreGeometryField genre={dominantGenre} />
      <div className={styles.cardContent}>
        <span className={styles.cardEyebrow}>
          {periodLabel.toUpperCase()} · 03 / TOP ŞARKI
        </span>

        {heroTrack && (
          <div className={styles.topHeroRow}>
            <div className={styles.topHeroCover}>
              {heroTrack.track_id ? (
                <CoverArt
                  kind="track"
                  id={heroTrack.track_id}
                  size={84}
                  alt={heroTrack.title ?? 'Şarkı kapağı'}
                  fallback={<Disc3 size={24} strokeWidth={1.5} color="#fff" />}
                />
              ) : (
                <Disc3 size={24} strokeWidth={1.5} color="#fff" />
              )}
            </div>
            <div className={styles.topHeroText}>
              <div className={styles.topHeroEyebrow}>EN ÇOK ÇALINAN</div>
              <div className={styles.topHeroName}>{heroTrack.title ?? '—'}</div>
              <div className={styles.topHeroArtist}>{heroTrack.artist ?? '—'}</div>
            </div>
          </div>
        )}

        <span className={styles.cardEyebrow} style={{ marginTop: 'auto' }}>
          TOP {restArtists.length} SANATÇI
        </span>
        <div className={styles.topList}>
          {restArtists.map((artist) => (
            <div className={styles.topRow} key={artist.rank}>
              <span className={styles.topRank}>{String(artist.rank).padStart(2, '0')}</span>
              <div className={styles.topCoverSm}>
                <CoverArt
                  kind="artist"
                  id={artist.name ?? ''}
                  size={32}
                  rounded
                  alt={artist.name ?? 'Sanatçı'}
                  fallback={<Mic2 size={14} strokeWidth={1.5} color="#fff" />}
                />
              </div>
              <div className={styles.topNameBlock}>
                <div className={styles.topName}>{artist.name ?? '—'}</div>
              </div>
            </div>
          ))}
        </div>

        <div className={styles.cardFooter}>
          <span className={styles.rossoMark}>ROSSO</span>
          <span className={styles.srcBadge}>
            {String(index + 1).padStart(2, '0')}/{String(total).padStart(2, '0')}
          </span>
        </div>
      </div>
    </div>
  )
}
