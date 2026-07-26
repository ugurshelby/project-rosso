import type { Metadata } from 'next'
import Link from 'next/link'
import { requireAuth } from '@/lib/auth'
import { MOODS, getMoodPlaylist } from '@/lib/analytics/mood'
import styles from '@/components/mood/mood.module.css'

export const metadata: Metadata = {
  title: 'Anlar — Rosso',
}

/**
 * Mood/an playlist'leri (FAZ MOOD). 5 sabit "an", içerik kişisel — kullanıcının
 * kendi dinleme örüntüsünden. "Dinleyen insanı anlatır" (kuzey yıldızı).
 */
export default async function MoodPage() {
  const user = await requireAuth()

  // Her mood için küçük bir önizleme (ilk 4 kapak + şarkı sayısı).
  const previews = await Promise.all(
    MOODS.map(async (m) => ({
      def: m,
      tracks: await getMoodPlaylist(user.id, m.key, 4),
    })),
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

      <div className={styles.moodGrid}>
        {previews.map(({ def, tracks }) => (
          <Link key={def.key} href={`/mood/${def.key}`} className={styles.moodCard}>
            <div className={styles.moodCovers} aria-hidden>
              {tracks.slice(0, 4).map((t, i) =>
                t.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={i} src={t.imageUrl} alt="" className={styles.moodCover} />
                ) : (
                  <div key={i} className={styles.moodCoverEmpty} />
                ),
              )}
              {tracks.length === 0 && <div className={styles.moodCoverEmpty} />}
            </div>
            <div className={styles.moodBody}>
              <span className={styles.moodEmoji} aria-hidden>{def.emoji}</span>
              <h2 className={styles.moodTitle}>{def.title}</h2>
              <p className={styles.moodTagline}>{def.tagline}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
