import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { moodByKey, getMoodPackage, getMoodWorkspace } from '@/lib/analytics/mood'
import { MoodWorkspace } from '@/components/mood/mood-workspace'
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
  //
  // 2026-08-01 (Aşama 3 · paket #6): sayfa `mood_pkg`'den okuyor (0169+0171) —
  // ~300 ms → 0,071 ms. Paket yoksa CANLI HESABA DÜŞMEZ, "hazırlanıyor" der
  // (§12.4-A). `/api/mood/create-playlist` bilinçli olarak RPC'de kaldı:
  // Spotify'a bayat liste yazmamak için.
  // Paket (cron üretimi) ve çalışma alanı (kullanıcı niyeti) PARALEL okunur —
  // ikisi ayrı tablo (migration 0255), biri diğerini beklemez.
  const [pkg, calismaAlani] = await Promise.all([
    getMoodPackage(user.id, mood.key),
    getMoodWorkspace(mood.key),
  ])
  const preparing = pkg === null
  const tracks = pkg ?? []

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
          spotify_id: t.spotifyId,
        }
      : null,
  }))

  return (
    <div className={styles.detailPage}>
      <Link href="/playlists/mood" className={styles.backLink}>
        <ArrowLeft size={16} aria-hidden />
        Anlar
      </Link>

      <MoodHero
        moodKey={mood.key}
        title={mood.title}
        tagline={mood.tagline}
        tint={mood.tint}
        trackCount={tracks.length - calismaAlani.hiddenTrackIds.length}
        exportedAt={calismaAlani.exportedAt}
        exportedPlaylistId={calismaAlani.exportedPlaylistId}
        weeklySyncEnabled={calismaAlani.weeklySyncEnabled}
      />

      <section className={playlistDetailStyles.trackSection} aria-label="Şarkılar">
        {preparing ? (
          <p className={styles.preparing} role="status">
            Müzik geçmişin analiz ediliyor — bu an birazdan hazır.
          </p>
        ) : (
          <MoodWorkspace
            moodKey={mood.key}
            rows={trackRows}
            initialHidden={calismaAlani.hiddenTrackIds}
          />
        )}
      </section>
    </div>
  )
}
