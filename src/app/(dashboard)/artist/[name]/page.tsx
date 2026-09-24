import type { Metadata } from 'next'
import { IntentLink } from '@/components/ui/intent-link'
import { BackButton } from '@/components/ui/back-button'
import { notFound } from 'next/navigation'
import { Mic2, Disc3, ExternalLink } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import {
  getArtistDetail,
  getArtistTopTracks,
  getArtistAlbums,
} from '@/lib/catalog/read'
import { getArtistSpotifySearchUrl } from '@/lib/platforms'
import { CoverArt } from '@/components/media/cover-art'
import { HeroReveal } from '@/components/ui/HeroReveal'
import {
  ListeningStats,
  RelationshipBanner,
  DiscoveredAlbumsGrid,
} from '@/components/catalog/listening-stats'
import { formatDate, formatMinutes } from '@/lib/catalog/format'
import styles from '@/components/catalog/catalog-detail.module.css'

export const metadata: Metadata = {
  title: 'Artist',
}

const NF = new Intl.NumberFormat('en-US')
const MAX_NAME_LENGTH = 200

interface PageProps {
  params: Promise<{ name: string }>
}

export default async function ArtistDetailPage({ params }: PageProps) {
  const { name: rawName } = await params
  let name = rawName
  try {
    name = decodeURIComponent(rawName)
  } catch {
    name = rawName
  }
  name = name.trim()

  if (!name || name.length > MAX_NAME_LENGTH) notFound()

  const user = await requireAuth()

  const [artist, topTracks, albums] = await Promise.all([
    getArtistDetail(user.id, name),
    getArtistTopTracks(user.id, name, 10),
    getArtistAlbums(user.id, name),
  ])

  if (!artist) notFound()

  const firstPlayed = formatDate(artist.firstPlayed)

  const stats: {
    label: string
    value: string
    icon: 'play' | 'clock' | 'disc' | 'calendar'
  }[] = [
    { label: 'Kez Dinledin', value: NF.format(artist.playCount), icon: 'play' },
    { label: 'Toplam Süre', value: formatMinutes(artist.totalMinutes), icon: 'clock' },
    { label: 'Farklı Şarkı', value: NF.format(artist.trackCount), icon: 'disc' },
  ]
  if (firstPlayed) {
    stats.push({ label: 'İlk Keşif', value: firstPlayed, icon: 'calendar' })
  }

  const relationshipDescription =
    artist.activeMonths >= 12
      ? `${artist.activeMonths} aydır müzik evreninin vazgeçilmez bir parçası · Toplam ${formatMinutes(artist.totalMinutes)} dinleme.`
      : artist.activeMonths <= 3
        ? `Son dönemde yoğun ilgi gösterdiğin bir sanatçı · ${NF.format(artist.playCount)} kez çaldın.`
        : `Düzenli dinlediğin değerli sanatçılardan biri · İlk keşif ${firstPlayed ?? 'kayıtlarda'}.`

  return (
    <div className={styles.page}>
      {/* Ambient background bloom */}
      <div className={styles.ambientBloom} aria-hidden />

      {/* Hero */}
      <header className={styles.hero}>
        <div className={styles.artContainer}>
          <HeroReveal>
            <CoverArt
              kind="artist"
              id={artist.name}
              size={400}
              alt={artist.name}
              className={`${styles.heroArt} ${styles.heroArtRound}`}
              fallback={<Mic2 size={56} strokeWidth={1.5} />}
            />
          </HeroReveal>
        </div>
        <div className={styles.heroText}>
          <span className={styles.heroKindBadge}>Sanatçı</span>
          <h1 className={styles.heroTitle}>{artist.name}</h1>
          <p className={styles.heroSub}>
            <span>{NF.format(artist.playCount)} dinleme</span>
            <span>·</span>
            <span>{NF.format(artist.trackCount)} şarkı</span>
            {artist.activeMonths > 0 && (
              <>
                <span>·</span>
                <span>{artist.activeMonths} aktif ay</span>
              </>
            )}
          </p>
        </div>
      </header>

      {/* Actions */}
      <div className={styles.actions}>
        <a
          href={getArtistSpotifySearchUrl(artist.name)}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.actionPrimary}
        >
          <ExternalLink size={16} strokeWidth={2} aria-hidden />
          Spotify&apos;da Dinle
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

      {/* Relationship Banner */}
      <RelationshipBanner
        kind="artist"
        title="Sanatçıyla Bağlantın"
        description={relationshipDescription}
        badgeLabel={artist.archetypeLabel}
        badgeTone="gold"
      />

      {/* Listening Stats */}
      <ListeningStats stats={stats} />

      {/* Most Played Top 10 */}
      {topTracks.length > 0 && (
        <>
          <h2 className={styles.sectionTitle}>
            <span className={styles.sectionEyebrow}>Kişisel Zirve</span>
            En Çok Dinlenen Şarkılar
          </h2>
          <div className={styles.insetGroupContainer}>
            <div className={styles.trackList}>
              {topTracks.map((t, i) => (
                <IntentLink
                  href={`/track/${t.trackId}`}
                  className={styles.trackRow}
                  key={t.trackId}
                >
                  <span className={styles.trackRank}>{String(i + 1).padStart(2, '0')}</span>
                  <CoverArt
                    kind="track"
                    id={t.trackId}
                    size={88}
                    alt=""
                    className={styles.trackThumb}
                    fallback={<Disc3 size={18} strokeWidth={1.5} />}
                  />
                  <div className={styles.trackMetaCol}>
                    <span className={styles.trackName}>{t.title}</span>
                    <span className={styles.trackSubDetails}>
                      {formatMinutes(t.minutes)}
                    </span>
                  </div>
                  <div className={styles.trackPlaysCol}>
                    <span className={styles.trackPlays}>{NF.format(t.playCount)} kez</span>
                  </div>
                </IntentLink>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Discovered Albums */}
      {albums.length > 0 && (
        <>
          <h2 className={styles.sectionTitle}>
            <span className={styles.sectionEyebrow}>Diskografi</span>
            Keşfettiğin Albümler
          </h2>
          <DiscoveredAlbumsGrid albums={albums} />
        </>
      )}

      <BackButton className={styles.backLink} fallbackHref="/dashboard" />
    </div>
  )
}
