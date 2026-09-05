import Link from 'next/link'
import dynamic from 'next/dynamic'
import { requireAuth } from '@/lib/auth'
import { phaseGuard } from '@/lib/phase/guard'
import { getJourneyArc, getJourneyYearsPackage } from '@/lib/journey/read'
import { getTasteProfile } from '@/lib/analytics/taste-profile'
import { matchVibeCard } from '@/lib/vibe-cards/match'
import styles from './journey.module.css'

const JourneyView = dynamic(
  () => import('@/components/journey/journey-view').then(m => ({ default: m.JourneyView })),
  {
    loading: () => <div className={styles.journeySkeleton} aria-busy="true" />
  }
)

/** Bento mozaiğinde bir yıl için kaç kapak gösterilir. */
const COVERS_PER_YEAR = 12

export default async function JourneyPage() {
  const user = await requireAuth('/journey')

  // P0.3 faz kilidi: veri yoksa boş ekran değil, açıklayıcı durum.
  const locked = await phaseGuard(user.id, 'canSeeJourney', 'Musical Journey', 3)
  if (locked) return locked

  const [arc, pkg, tasteProfile] = await Promise.all([
    getJourneyArc(user.id),
    getJourneyYearsPackage(user.id, COVERS_PER_YEAR),
    getTasteProfile(user.id),
  ])

  if (!pkg) {
    return (
      <div className={styles.emptyPage}>
        <h1 className={styles.emptyTitle}>Your Journey is being prepared</h1>
        <p className={styles.emptyBody}>
          Your music history is being analyzed. It’ll be here in a few minutes.
        </p>
        <Link href="/recap" className={styles.backLink}>← Back to Recaps</Link>
      </div>
    )
  }

  const { years, covers } = pkg

  if (!arc || years.length === 0) {
    return (
      <div className={styles.emptyPage}>
        <h1 className={styles.emptyTitle}>Not enough listening yet</h1>
        <p className={styles.emptyBody}>
          Journey needs a little more music to accumulate.
        </p>
        <Link href="/recap" className={styles.backLink}>← Back to Recaps</Link>
      </div>
    )
  }

  return (
    <JourneyView
      arc={arc}
      years={years}
      covers={covers}
      vibeCardId={matchVibeCard(tasteProfile, user.id)}
      userId={user.id}
    />
  )
}
