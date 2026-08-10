import Link from 'next/link'
import { requireAuth } from '@/lib/auth'
import { getRecapDetail } from '@/lib/recap/read'
import { cleanTrackTitle } from '@/lib/recap/clean-title'
import { pickRecapCoverArt } from '@/lib/recap/cover-art'
import type { RecapExtrasPayload } from '@/lib/recap/read'
import { RecapDeck } from '@/components/recap/recap-deck'
import type { NumberOneData } from '@/components/recap/cards/number-one-card'
import type { ObsessionData } from '@/components/recap/cards/obsession-card'
import type { PeakDayData } from '@/components/recap/cards/peak-day-card'
import type { TopTrack } from '@/components/recap/cards/top-tracks-card'
import styles from './empty.module.css'

/** 'YYYY-MM-DD' → '15 MART' (UTC — yerel saat kaymasın). */
function formatBigDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return ''
  return new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', timeZone: 'UTC' })
    .format(new Date(Date.UTC(y, m - 1, d)))
    .toLocaleUpperCase('tr-TR')
}

function buildNumberOne(extras: RecapExtrasPayload | null): NumberOneData | null {
  const no = extras?.number_one
  if (!no) return null
  const showArtist = Boolean(no.artist_name && no.artist_hours != null && no.artist_hours > 0)
  const showTrack = Boolean(no.track_title && no.track_hours != null && no.track_hours > 0)
  if (!showArtist && !showTrack) return null
  return {
    artistName: no.artist_name,
    artistHours: no.artist_hours,
    trackTitle: no.track_title,
    trackArtist: no.track_artist,
    trackHours: no.track_hours,
  }
}

function findObsessionImage(
  title: string,
  topTracks: TopTrack[],
  peakDay: PeakDayData | null,
): string | null {
  const norm = (s: string) => cleanTrackTitle(s).trim().toLowerCase()
  const key = norm(title)
  const fromTop = topTracks.find((t) => norm(t.title) === key)
  if (fromTop?.image_url) return fromTop.image_url
  const fromPeak = peakDay?.tracks.find((t) => norm(t.title) === key)
  return fromPeak?.image_url ?? null
}

export default async function RecapDetailPage({
  params,
}: {
  params: Promise<{ period_label: string }>
}) {
  const user = await requireAuth('/recap')
  const { period_label } = await params

  const recap = await getRecapDetail(user.id, decodeURIComponent(period_label))
  if (recap?.cover) {
    const coverArtId = pickRecapCoverArt(`${user.id}:${recap.periodLabel}`)

    const yearMatrix: import('@/components/recap/recap-deck').RecapDeckData['yearMatrix'] =
      recap.year !== null
        ? {
            minutes: recap.manifesto?.minutes ?? null,
            newArtists: recap.discovery?.new_artists ?? null,
            streakDays: recap.streak?.days ?? null,
            peakDayLabel: recap.peakDay ? formatBigDate(recap.peakDay.day) : null,
          }
        : null

    let placard: import('@/components/recap/recap-deck').RecapDeckData['placard'] = null
    if (recap.manifesto && recap.manifesto.minutes > 0) {
      placard = {
        volumeLabel:
          recap.year !== null ? `VOL. ${recap.year}` : recap.periodLabel.toLocaleUpperCase('tr-TR'),
        minutes: recap.manifesto.minutes,
        tracks: recap.manifesto.tracks,
        artists: recap.manifesto.artists,
        coverArtId,
      }
    }

    const peakDay: PeakDayData | null = recap.peakDay
      ? {
          day: recap.peakDay.day,
          minutes: recap.peakDay.minutes,
          plays: recap.peakDay.plays,
          tracks: recap.peakDay.tracks.map((t) => ({
            title: t.title,
            artist: t.artist,
            plays: t.plays,
            image_url: t.image_url ?? null,
          })),
        }
      : null

    const topTracks: TopTrack[] = recap.topTracks

    let obsession: ObsessionData | null = null
    if (recap.obsession) {
      obsession = {
        title: recap.obsession.title,
        artist: recap.obsession.artist,
        plays: recap.obsession.plays,
        hours: recap.obsession.hours,
        sharePct: recap.obsession.share_pct,
        spanDays: recap.obsession.span_days,
        peakWindowPlays: recap.obsession.peak_window_plays,
        peakWindowStart: recap.obsession.peak_window_start,
        imageUrl: findObsessionImage(recap.obsession.title, topTracks, peakDay),
      }
    }

    return (
      <RecapDeck
        data={{
          title: recap.year !== null ? String(recap.year) : recap.periodLabel,
          coverArtId,
          issueLabel: recap.cover.issue_label,
          manifesto: recap.manifesto
            ? {
                ...recap.manifesto,
                genre_count: recap.extras?.genre_variety?.genre_count,
                new_artists: recap.extras?.discovery_total?.new_artists,
                listening_age: recap.extras?.listening_age?.age,
              }
            : null,
          topArtists: recap.topArtists.map((a, i) =>
            i === 0 && recap.extras?.number_one?.artist_name === a.name
              ? { ...a, hours: recap.extras.number_one.artist_hours }
              : a,
          ),
          topTracks,
          discovery: recap.discovery,
          streak: recap.streak,
          peakDay,
          soundscape: recap.soundscape
            ? { hourly: recap.soundscape.hourly, peakHour: recap.soundscape.peak_hour }
            : null,
          mood: recap.mood,
          obsession,
          numberOne: buildNumberOne(recap.extras),
          yearMatrix,
          placard,
        }}
      />
    )
  }

  return (
    <main className={styles.wrap}>
      <div className={styles.card}>
        <p className={styles.eyebrow}>YENİDEN KURULUYOR</p>
        <h1 className={styles.title}>Recap ekranları yenileniyor</h1>
        <p className={styles.body}>
          Recap deneyimini baştan tasarlıyoruz. Verilerin yerinde duruyor —
          yeni ekranlar hazır olduğunda burada olacaklar.
        </p>
        <Link className={styles.back} href="/recap">
          Recap arşivine dön
        </Link>
      </div>
    </main>
  )
}
