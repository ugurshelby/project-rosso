import Link from 'next/link'
import dynamic from 'next/dynamic'
import { requireAuth } from '@/lib/auth'
import { phaseGuard } from '@/lib/phase/guard'
import {
  getJourneyArc,
  getJourneyYearCovers,
  getJourneyYears,
  type JourneyCover,
} from '@/lib/journey/read'
import { getTasteProfile } from '@/lib/analytics/taste-profile'
import { matchVibeCard } from '@/lib/vibe-cards/match'
import styles from './journey.module.css'

// B2.5 (2026-07-19, gece oturumu performans turu): ağır motion/react
// bileşenleri kendi chunk'larına ayrıldı (dashboard.tsx'teki chart
// deseniyle aynı) — diğer rotaların paylaşımlı bundle'ı şişmiyor.
const JourneyView = dynamic(() => import('@/components/journey/journey-view').then(m => ({ default: m.JourneyView })))

/** Bento mozaiğinde bir yıl için kaç kapak gösterilir. */
const COVERS_PER_YEAR = 12

// FAZ D (2026-07-19, big-changes.md): kilit sistemi, anket (ritüel) ve
// algoritmik anlatı motoru kaldırıldı. Journey artık recap verisi hazır
// olduğu anda doğrudan açılır — kilit, anket ve şablon-cümle üretimi yok.
// Kural: veriyi doğrudan gösteren her şey kalır, kural-tabanlı yorum gider.
export default async function JourneyPage() {
  const user = await requireAuth('/journey')

  // P0.3 faz kilidi: veri yoksa boş ekran değil, açıklayıcı durum.
  const locked = await phaseGuard(user.id, 'canSeeJourney', 'Musical Journey', 3)
  if (locked) return locked

  const [arc, years, tasteProfile] = await Promise.all([
    getJourneyArc(user.id),
    getJourneyYears(user.id),
    getTasteProfile(user.id),
  ])

  // Kapak mozaikleri: her yıl için paralel. Yıl sayısı az (Efendim'de 7), tek
  // seferde çekmek sayfayı yavaşlatmıyor ve istemcide bekleme olmuyor.
  const coverPairs = await Promise.all(
    years.map(async (y) => [y.year, await getJourneyYearCovers(user.id, y.year, COVERS_PER_YEAR)] as const),
  )
  const covers: Record<number, JourneyCover[]> = Object.fromEntries(coverPairs)

  // Yıl verisi yoksa yolculuk anlatılamaz — uydurma ekran göstermeyiz.
  if (!arc || years.length === 0) {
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
    <JourneyView
      arc={arc}
      years={years}
      covers={covers}
      vibeCardId={matchVibeCard(tasteProfile, user.id)}
      userId={user.id}
    />
  )
}
