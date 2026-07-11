import { redirect } from 'next/navigation'
import Link from 'next/link'
import { requireAuth } from '@/lib/auth'
import {
  getJourneyArc,
  getJourneyLockStatus,
  getJourneyNarrativeText,
} from '@/lib/journey/read'
import { JourneyView } from '@/components/journey/journey-view'
import styles from './journey.module.css'

export default async function JourneyPage() {
  const user = await requireAuth('/journey')

  const lock = await getJourneyLockStatus(user.id)
  if (!lock.unlocked) {
    redirect('/recap')
  }

  const [arc, narrative] = await Promise.all([
    getJourneyArc(user.id),
    getJourneyNarrativeText(user.id),
  ])

  if (!arc) {
    return (
      <div className={styles.emptyPage}>
        <h1 className={styles.emptyTitle}>Henüz yeterli dinleme yok</h1>
        <p className={styles.emptyBody}>
          Yolculuğun için biraz daha müzik birikmesi gerekiyor.
        </p>
        <Link href="/recap" className={styles.backLink}>← Recap&apos;lere dön</Link>
      </div>
    )
  }

  return (
    <div className={styles.pageWrap}>
      <Link href="/recap" className={styles.backLink}>← Recap&apos;lere dön</Link>
      <JourneyView arc={arc} narrative={narrative} />
    </div>
  )
}
