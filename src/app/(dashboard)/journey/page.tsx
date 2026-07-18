import Link from 'next/link'
import dynamic from 'next/dynamic'
import { requireAuth } from '@/lib/auth'
import {
  getJourneyArc,
  getJourneyLockStatus,
  getJourneyMilestones,
  getJourneyNarratives,
  getJourneySurveyState,
  getJourneyYearCovers,
  getJourneyYears,
  getRitualState,
  type JourneyCover,
} from '@/lib/journey/read'
import styles from './journey.module.css'

// B2.5 (2026-07-19, gece oturumu performans turu): ağır motion/react
// bileşenleri kendi chunk'larına ayrıldı (dashboard.tsx'teki chart
// deseniyle aynı) — diğer rotaların paylaşımlı bundle'ı şişmiyor.
const JourneyView = dynamic(() => import('@/components/journey/journey-view').then(m => ({ default: m.JourneyView })))
const JourneyRitual = dynamic(() =>
  import('@/components/journey/journey-ritual').then(m => ({ default: m.JourneyRitual })),
)

/** Bento mozaiğinde bir yıl için kaç kapak gösterilir. */
const COVERS_PER_YEAR = 12

export default async function JourneyPage() {
  const user = await requireAuth('/journey')

  const lock = await getJourneyLockStatus(user.id)
  if (!lock.unlocked) {
    // Kilitli — ritüel ekranı (plan §1). Redirect yerine tam ekran ritüel
    // burada render edilir; "kilit ikonu → ritüel" akışı Journey sayfasının
    // kendisi üzerinden yürür.
    const [availableYears, ritualState] = await Promise.all([
      getJourneySurveyState(user.id),
      getRitualState(user.id),
    ])
    return <JourneyRitual availableYears={availableYears} initialState={ritualState} />
  }

  const [arc, narrativeMap, years, ritualState, milestoneAnswers] = await Promise.all([
    getJourneyArc(user.id),
    getJourneyNarratives(user.id),
    getJourneyYears(user.id),
    getRitualState(user.id),
    getJourneyMilestones(user.id),
  ])

  // Anlatı artık YIL BAŞINA (0069). Map sunucu→istemci sınırında serialize
  // EDİLMEZ (sessizce boş nesneye dönerdi) → düz nesneye çeviriyoruz.
  const narratives: Record<number, string> = Object.fromEntries(narrativeMap)

  // Rozetler: bir yıl birden fazla ritüel kategorisine seçilmiş olabilir
  // (spec §1.3, çoklu-yıl kararı) — yıl → o yılı seçen kategori anahtarları.
  const ritualBadgesByYear: Record<number, string[]> = {}
  for (const q of ritualState) {
    for (const y of q.years) {
      ritualBadgesByYear[y] = [...(ritualBadgesByYear[y] ?? []), q.questionKey]
    }
  }

  // Kapak mikro başlığı: milestones'ın vibe ekseninin İLK seçimi (spec §1.2).
  const microTitleVibeByYear: Record<number, string> = {}
  for (const m of milestoneAnswers) {
    if (m.vibe[0]) microTitleVibeByYear[m.year] = m.vibe[0]
  }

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
      narratives={narratives}
      ritualBadgesByYear={ritualBadgesByYear}
      microTitleVibeByYear={microTitleVibeByYear}
    />
  )
}
