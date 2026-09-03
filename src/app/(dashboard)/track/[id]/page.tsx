import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { BackButton } from '@/components/ui/back-button'
import { Disc3, ExternalLink } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { isUuid } from '@/lib/security/route-params'
import { getTrackDetail, getTrackTimeline } from '@/lib/catalog/read'
import { getTrackSpotifyUrl } from '@/lib/platforms'
import { CoverArt } from '@/components/media/cover-art'
import {
  ListeningStats,
  ListeningTimeline,
  formatDate,
  formatMinutes,
} from '@/components/catalog/listening-stats'
import styles from '@/components/catalog/catalog-detail.module.css'

export const metadata: Metadata = {
  title: 'Track',
}

const NF = new Intl.NumberFormat('en-US')

interface PageProps {
  params: Promise<{ id: string }>
}

/**
 * Şarkı detayı — tek rota, seçilen şarkı sayfayı doldurur (Efendim'in isteği:
 * "her track için ayrı url değil, standart format").
 *
 * ALBÜM GÖSTERİLMİYOR: tracks.album canlıda 0/11679 dolu. Boş satır basmak
 * yerine hiç göstermiyoruz.
 */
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

  // Yalnız GERÇEK değeri olan istatistikler.
  const stats: { label: string; value: string }[] = []
  if (track.playCount > 0) {
    stats.push({ label: 'kez dinledin', value: NF.format(track.playCount) })
    stats.push({ label: 'total time', value: formatMinutes(track.totalMinutes) })
  }
  if (firstPlayed) stats.push({ label: 'first discovery', value: firstPlayed })
  if (track.playlistCount > 0) {
    stats.push({
      label: track.playlistCount === 1 ? 'playlist’inde' : 'playlist’inde',
      value: NF.format(track.playlistCount),
    })
  }

  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <CoverArt
          kind="track"
          id={track.id}
          size={400}
          alt=""
          className={styles.heroArt}
          fallback={<Disc3 size={48} strokeWidth={1} />}
        />
        <div className={styles.heroText}>
          <span className={styles.heroKind}>Track</span>
          <h1 className={styles.heroTitle}>{track.title}</h1>
          {artist && (
            <p className={styles.heroSub}>
              <Link
                href={`/artist/${encodeURIComponent(artist)}`}
                className={styles.heroSubLink}
              >
                {track.artists.join(', ')}
              </Link>
            </p>
          )}
        </div>
      </header>

      <div className={styles.actions}>
        {spotifyUrl && (
          <a
            href={spotifyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.actionPrimary}
          >
            <ExternalLink size={16} strokeWidth={2} aria-hidden />
            Open in Spotify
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
          <ListeningStats stats={stats} />

          {/* KATMAN 5: eskiden >= 2 idi → yeni keşifler (tek kova) gizleniyordu.
              Artık >= 1: adaptif kovalar sayesinde tek bar da anlamlı ( ör. bu
              hafta 12 kez). ListeningTimeline kendi içinde de tek noktaya izin verir. */}
          {timeline.length >= 1 && (
            <>
              <h2 className={styles.sectionTitle}>Your listening rhythm</h2>
              <ListeningTimeline points={timeline} />
            </>
          )}
        </>
      )}

      <BackButton className={styles.backLink} fallbackHref="/dashboard" />
    </div>
  )
}
