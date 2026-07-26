import type { Metadata } from 'next'
import { requireAuth } from '@/lib/auth'
import { MOODS, getMoodPlaylist } from '@/lib/analytics/mood'
import { PlaylistCard, type PlaylistCardData } from '@/components/playlists/playlist-card'
import playlistStyles from '@/components/playlists/playlists.module.css'
import styles from '@/components/mood/mood.module.css'

export const metadata: Metadata = {
  title: 'Anlar — Rosso',
}

/**
 * Mood/an playlist'leri (FAZ MOOD). Playlist sayfasıyla BİREBİR aynı görsel dil:
 * aynı PlaylistCard ızgarası. Her mood bir "playlist kartı" gibi görünür.
 */
export default async function MoodPage() {
  const user = await requireAuth()

  // Her mood için kapak + şarkı sayısı (kart görünümü playlist ile aynı).
  const cards = await Promise.all(
    MOODS.map(async (m) => {
      const tracks = await getMoodPlaylist(user.id, m.key, 30)
      const cover = tracks.find((t) => t.imageUrl)?.imageUrl ?? null
      const data: PlaylistCardData = {
        id: m.key,
        name: `${m.emoji} ${m.title}`,
        platform: 'spotify',
        track_count: tracks.length,
        cover_url: cover,
        synced_at: null,
      }
      return { def: m, data }
    }),
  )

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>ANLAR</p>
        <h1 className={styles.title}>Gününün Farklı Sen&apos;leri</h1>
        <p className={styles.subtitle}>
          Rosso, dinleme örüntünden gününün anlarını çıkardı. Her biri senin
          verinden — kimsenin değil.
        </p>
      </header>

      <div className={playlistStyles.grid} aria-label="Anlar ızgarası">
        {cards.map(({ def, data }) => (
          <PlaylistCard key={def.key} playlist={data} href={`/mood/${def.key}`} compact />
        ))}
      </div>
    </div>
  )
}
