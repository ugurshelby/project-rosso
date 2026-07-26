import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { moodByKey, getMoodPlaylist } from '@/lib/analytics/mood'
import { MoodTrackList } from '@/components/mood/mood-track-list'
import styles from '@/components/mood/mood.module.css'

interface PageProps {
  params: Promise<{ key: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { key } = await params
  const mood = moodByKey(key)
  return { title: mood ? `${mood.title} — Rosso` : 'Anlar — Rosso' }
}

export default async function MoodDetailPage({ params }: PageProps) {
  const { key } = await params
  const mood = moodByKey(key)
  if (!mood) notFound()

  const user = await requireAuth()
  const tracks = await getMoodPlaylist(user.id, mood.key, 40)

  return (
    <div className={styles.page}>
      <Link href="/mood" className={styles.backLink}>
        <ArrowLeft size={16} aria-hidden />
        Anlar
      </Link>

      <header className={styles.detailHeader}>
        <span className={styles.detailEmoji} aria-hidden>{mood.emoji}</span>
        <div>
          <h1 className={styles.title}>{mood.title}</h1>
          <p className={styles.subtitle}>{mood.tagline}</p>
        </div>
      </header>

      <MoodTrackList
        moodKey={mood.key}
        moodTitle={mood.title}
        tracks={tracks.map((t) => ({
          trackId: t.trackId,
          title: t.title,
          artistName: t.artistName,
          imageUrl: t.imageUrl,
          moodPlayCount: t.moodPlayCount,
        }))}
      />
    </div>
  )
}
