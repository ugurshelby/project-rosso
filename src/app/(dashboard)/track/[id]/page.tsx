import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { BackButton } from '@/components/ui/back-button'
import { Disc3, ExternalLink, Star, Moon, Sun, Sparkles } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { isUuid } from '@/lib/security/route-params'
import { getTrackDetail, getTrackTimeline } from '@/lib/catalog/read'
import { getTrackSpotifyUrl } from '@/lib/platforms'
import { CoverArt } from '@/components/media/cover-art'
import { HeroReveal } from '@/components/ui/HeroReveal'
import {
  ListeningStats,
  ListeningTimeline,
  RelationshipBanner,
} from '@/components/catalog/listening-stats'
import { formatDate, formatMinutes } from '@/lib/catalog/format'
import styles from '@/components/catalog/catalog-detail.module.css'

export const metadata: Metadata = {
  title: 'Track',
}

const NF = new Intl.NumberFormat('en-US')

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function TrackDetailPage({ params }: PageProps) {
  const { id } = await params
  if (!isUuid(id)) notFound()

  const user = await requireAuth()

  const [track, timeline] = await Promise.all([
    getTrackDetail(user.id, id),
    getTrackTimeline(user.id, id),
  ])

  if (!track) notFound()

  const artist = track.artists[0] ?? null
  const spotifyUrl = getTrackSpotifyUrl(track.spotifyId)
  const firstPlayed = formatDate(track.firstPlayed)

  const stats: {
    label: string
    value: string
    icon: 'play' | 'clock' | 'calendar' | 'disc' | 'star'
  }[] = []

  if (track.playCount > 0) {
    stats.push({ label: 'Kez Dinledin', value: NF.format(track.playCount), icon: 'play' })
    stats.push({ label: 'Toplam Süre', value: formatMinutes(track.totalMinutes), icon: 'clock' })
  }
  if (firstPlayed) {
    stats.push({ label: 'İlk Keşif', value: firstPlayed, icon: 'calendar' })
  }
  if (track.playlistCount > 0) {
    stats.push({
      label: 'Playlist’inde',
      value: `${NF.format(track.playlistCount)} liste`,
      icon: 'disc',
    })
  }
  if (track.isTalisman) {
    stats.push({
      label: 'Geçilme Oranı',
      value: `%${track.skipRate} (Tılsım)`,
      icon: 'star',
    })
  }

  // Relationship description
  let relTitle = 'Şarkıyla Bağlantın'
  let relDesc = `${firstPlayed ?? 'Uzun süredir'} kütüphanende · Toplam ${NF.format(track.playCount)} kez çaldın.`
  let badgeLabel = 'Düzenli Dinleme'
  let badgeTone: 'gold' | 'purple' | 'cyan' = 'purple'

  if (track.isTalisman) {
    relTitle = 'Kişisel Tılsımın'
    relDesc = `Bu şarkıyı neredeyse hiç atlamıyorsun (%${track.skipRate} skip) · Kusursuz odaklanma ve aidiyet.`
    badgeLabel = '★ Tılsım Şarkı'
    badgeTone = 'gold'
  } else if (track.circadianCentroid) {
    relTitle = `${track.circadianTag ?? 'Sirkadiyen'} Ritmi`
    relDesc = `Bu şarkıyı en çok saat ${track.circadianCentroid} civarında dinliyorsun.`
    badgeLabel = `Saat ${track.circadianCentroid}`
    badgeTone = 'cyan'
  }

  return (
    <div className={styles.page}>
      {/* Ambient background bloom */}
      <div className={styles.ambientBloom} aria-hidden />

      {/* Hero */}
      <header className={styles.hero}>
        <div className={styles.artContainer}>
          <HeroReveal>
            <CoverArt
              kind="track"
              id={track.id}
              size={400}
              alt={track.title}
              className={styles.heroArt}
              fallback={<Disc3 size={56} strokeWidth={1.5} />}
            />
          </HeroReveal>
        </div>
        <div className={styles.heroText}>
          <span className={styles.heroKindBadge}>Şarkı</span>
          <h1 className={styles.heroTitle}>{track.title}</h1>
          <p className={styles.heroSub}>
            {artist && (
              <Link
                href={`/artist/${encodeURIComponent(artist)}`}
                className={styles.heroSubLink}
              >
                {track.artists.join(', ')}
              </Link>
            )}
            {track.album && (
              <>
                <span>·</span>
                <Link
                  href={`/album/${encodeURIComponent(track.album)}${artist ? `?artist=${encodeURIComponent(artist)}` : ''}`}
                  className={styles.heroSubLink}
                >
                  {track.album}
                </Link>
              </>
            )}
          </p>
        </div>
      </header>

      {/* Actions */}
      <div className={styles.actions}>
        {spotifyUrl && (
          <a
            href={spotifyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.actionPrimary}
          >
            <ExternalLink size={16} strokeWidth={2} aria-hidden />
            Spotify&apos;da Dinle
          </a>
        )}
        {track.genres.length > 0 && (
          <div className={styles.genreRow}>
            {track.genres.map((g) => (
              <span className={styles.genreChip} key={g}>
                {g}
              </span>
            ))}
          </div>
        )}
      </div>

      {track.playCount === 0 ? (
        <p className={styles.empty}>
          Bu şarkıyı henüz dinlememişsin — playlist&apos;inde duruyor ama kayıtlarda yok.
        </p>
      ) : (
        <>
          {/* Relationship Banner */}
          <RelationshipBanner
            kind="track"
            title={relTitle}
            description={relDesc}
            badgeLabel={badgeLabel}
            badgeTone={badgeTone}
          />

          {/* Listening Stats */}
          <ListeningStats stats={stats} />

          {/* Listening Timeline */}
          {timeline.length >= 1 && (
            <>
              <h2 className={styles.sectionTitle}>
                <span className={styles.sectionEyebrow}>Zaman İçindeki Akış</span>
                Dinleme Ritmin
              </h2>
              <ListeningTimeline points={timeline} />
            </>
          )}
        </>
      )}

      <BackButton className={styles.backLink} fallbackHref="/dashboard" />
    </div>
  )
}
