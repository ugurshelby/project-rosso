import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { moodByKey, getMoodPlaylist, MOOD_TRACK_LIMIT } from '@/lib/analytics/mood'
import { TrackTable } from '@/components/playlists/track-table'
import { MoodHero } from '@/components/mood/mood-hero'
import playlistDetailStyles from '@/components/playlists/playlist-detail.module.css'
import styles from '@/components/mood/mood.module.css'

interface PageProps {
  params: Promise<{ key: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { key } = await params
  const mood = moodByKey(key)
  return { title: mood ? `${mood.title} — Rosso` : 'Anlar — Rosso' }
}

/**
 * Mood detay — playlist DETAY sayfasıyla BİREBİR aynı yapı: hero + TrackTable
 * (gerçek playlist bileşeni). Fark yalnız "Spotify'a ekle" (mood'un playlist'i yok,
 * kullanıcı isterse oluşturur).
 */
export default async function MoodDetailPage({ params }: PageProps) {
  const { key } = await params
  const mood = moodByKey(key)
  if (!mood) notFound()

  const user = await requireAuth()
  // 2026-07-30: Efendim'in ürün kararı — mood playlist'leri sabit 50 şarkı
  // (`MOOD_TRACK_LIMIT`). Eskiden 40'tı; liste sayfası ise 30 istiyordu, yani
  // aynı mood iki yerde iki farklı uzunlukta görünüyordu.
  const tracks = await getMoodPlaylist(user.id, mood.key, MOOD_TRACK_LIMIT)

  // Mood şarkılarını TrackTable'ın beklediği satır şekline map et.
  const trackRows = tracks.map((t, i) => ({
    position: i,
    tracks: t.trackId
      ? {
          id: t.trackId,
          title: t.title,
          artist_name: t.artistName ?? '',
          isrc: null,
          duration_ms: null,
          album: null,
          album_image_url: t.imageUrl,
          spotify_id: null,
        }
      : null,
  }))

  return (
    <div className={styles.detailPage}>
      <Link href="/mood" className={styles.backLink}>
        <ArrowLeft size={16} aria-hidden />
        Anlar
      </Link>

      <MoodHero
        moodKey={mood.key}
        title={mood.title}
        tagline={mood.tagline}
        tint={mood.tint}
        trackCount={tracks.length}
      />

      <section className={playlistDetailStyles.trackSection} aria-label="Şarkılar">
        <TrackTable rows={trackRows} />
      </section>
    </div>
  )
}
