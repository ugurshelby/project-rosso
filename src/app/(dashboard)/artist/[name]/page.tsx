import type { Metadata } from 'next'
import Link from 'next/link'
import { BackButton } from '@/components/ui/back-button'
import { notFound } from 'next/navigation'
import { Mic2, Disc3, ExternalLink } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { getArtistDetail, getArtistTopTracks } from '@/lib/catalog/read'
import { getArtistSpotifySearchUrl } from '@/lib/platforms'
import { CoverArt } from '@/components/media/cover-art'
import {
  ListeningStats,
  formatDate,
  formatMinutes,
} from '@/components/catalog/listening-stats'
import styles from '@/components/catalog/catalog-detail.module.css'

export const metadata: Metadata = {
  title: 'Sanatçı — Rosso',
}

const NF = new Intl.NumberFormat('tr-TR')

/** Sanatçı adı URL'den gelir. Parametreli RPC → SQL enjeksiyonu yok, ama
 *  saçma uzunlukta girdiyi DB'ye hiç göndermeyelim. */
const MAX_NAME_LENGTH = 200

interface PageProps {
  params: Promise<{ name: string }>
}

/**
 * Sanatçı detayı. Sanatçı ayrı bir TABLO değil — tracks.artists[1] üzerinden
 * isimle toplanır (canlıda spotify_artist_ids 0/11679 dolu, id ile eşleşme yok).
 * Bu yüzden rota /artist/[name] ve "Spotify'da aç" bir ARAMA linki.
 */
export default async function ArtistDetailPage({ params }: PageProps) {
  const { name: rawName } = await params
  const name = decodeURIComponent(rawName)

  if (!name || name.length > MAX_NAME_LENGTH) notFound()

  const user = await requireAuth()

  const [artist, topTracks] = await Promise.all([
    getArtistDetail(user.id, name),
    getArtistTopTracks(user.id, name, 10),
  ])

  // getArtistDetail, hiç dinleme yoksa null döner → bu kullanıcı için sanatçı yok.
  if (!artist) notFound()

  const firstPlayed = formatDate(artist.firstPlayed)

  const stats: { label: string; value: string }[] = [
    { label: 'kez dinledin', value: NF.format(artist.playCount) },
    { label: 'toplam süre', value: formatMinutes(artist.totalMinutes) },
    { label: 'farklı şarkı', value: NF.format(artist.trackCount) },
  ]
  if (firstPlayed) stats.push({ label: 'ilk keşif', value: firstPlayed })

  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <CoverArt
          kind="artist"
          id={artist.name}
          size={400}
          alt=""
          className={`${styles.heroArt} ${styles.heroArtRound}`}
          fallback={<Mic2 size={48} strokeWidth={1} />}
        />
        <div className={styles.heroText}>
          <span className={styles.heroKind}>Sanatçı</span>
          <h1 className={styles.heroTitle}>{artist.name}</h1>
          <p className={styles.heroSub}>
            {NF.format(artist.playCount)} dinleme · {NF.format(artist.trackCount)} şarkı
          </p>
        </div>
      </header>

      <div className={styles.actions}>
        <a
          href={getArtistSpotifySearchUrl(artist.name)}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.actionPrimary}
        >
          <ExternalLink size={16} strokeWidth={2} aria-hidden />
          Spotify&apos;da ara
        </a>
        {artist.genres.length > 0 && (
          <div className={styles.genreRow}>
            {artist.genres.slice(0, 6).map((g) => (
              <span className={styles.genreChip} key={g}>
                {g}
              </span>
            ))}
          </div>
        )}
      </div>

      <ListeningStats stats={stats} />

      {topTracks.length > 0 && (
        <>
          <h2 className={styles.sectionTitle}>En çok dinlediklerin</h2>
          <div className={styles.trackList}>
            {topTracks.map((t, i) => (
              <Link href={`/track/${t.trackId}`} className={styles.trackRow} key={t.trackId}>
                <span className={styles.trackRank}>{i + 1}</span>
                <CoverArt
                  kind="track"
                  id={t.trackId}
                  size={88}
                  alt=""
                  className={styles.trackThumb}
                  fallback={<Disc3 size={18} strokeWidth={1.5} />}
                />
                <span className={styles.trackName}>{t.title}</span>
                <span className={styles.trackPlays}>{NF.format(t.playCount)} kez</span>
              </Link>
            ))}
          </div>
        </>
      )}

      <BackButton className={styles.backLink} fallbackHref="/dashboard" />
    </div>
  )
}
