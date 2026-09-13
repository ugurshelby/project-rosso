import Link from 'next/link'
import dynamic from 'next/dynamic'
import { requireAuth } from '@/lib/auth'
import { getPhaseState } from '@/lib/phase/read'
import { LockedPreview } from '@/components/ui/locked-preview'
import { JourneyPreviewBackdrop } from '@/components/journey/journey-preview-backdrop'
import { getJourneyArc, getJourneyYearsPackage } from '@/lib/journey/read'
import { getTasteProfile } from '@/lib/analytics/taste-profile'
import { matchVibeCard } from '@/lib/vibe-cards/match'
import { CarSessionsBento } from './car-sessions-bento'
import { Suspense } from 'react'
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

  // Tüm veritabanı ve durum sorgularını tek bir paralel turda çek (TTFB optimizasyonu)
  const [phaseState, arc, pkg, tasteProfile] = await Promise.all([
    getPhaseState(user.id),
    getJourneyArc(user.id),
    getJourneyYearsPackage(user.id, COVERS_PER_YEAR),
    getTasteProfile(user.id),
  ])

  // Katman 2 (L2 — Streaming History) kilit kontrolü:
  // L1 kullanıcısına arayüzü asla boş bırakma; zengin Journey sahnesini blurlu göster.
  if (!phaseState.capabilities.canSeeJourney) {
    return (
      <LockedPreview
        variant="fullscreen"
        badgeLabel="Katman 2 · Dinleme Geçmişi ZIP’i Gerekir"
        title="Müzikal Yolculuğunun Kapısını Aç"
        description="Rosso’nun senin yıllar içindeki müzik rotanı, unutulmuş takıntılarını ve kırılma anlarını çizebilmesi için Spotify Dinleme Geçmişi verine ihtiyacı var."
        ctaText="Dinleme Geçmişi ZIP’ini Yükle"
        href="/data"
      >
        <JourneyPreviewBackdrop />
      </LockedPreview>
    )
  }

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
      hasL3={tasteProfile.hasL3}
      carSessionsNode={
        <Suspense fallback={null}>
          <CarSessionsBento userId={user.id} hasL3={tasteProfile.hasL3} />
        </Suspense>
      }
    />
  )
}
