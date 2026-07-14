import Link from 'next/link'
import { requireAuth } from '@/lib/auth'
import {
  getJourneyArc,
  getJourneyLockStatus,
  getJourneyNarratives,
  getJourneySurveyState,
  getJourneyYearCovers,
  getJourneyYears,
  getRitualState,
  type JourneyCover,
} from '@/lib/journey/read'
import { JourneyView } from '@/components/journey/journey-view'
import { JourneyRitual } from '@/components/journey/journey-ritual'
import styles from './journey.module.css'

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

  const [arc, narrativeMap, years] = await Promise.all([
    getJourneyArc(user.id),
    getJourneyNarratives(user.id),
    getJourneyYears(user.id),
  ])

  // Anlatı artık YIL BAŞINA (0069). Map sunucu→istemci sınırında serialize
  // EDİLMEZ (sessizce boş nesneye dönerdi) → düz nesneye çeviriyoruz.
  const narratives: Record<number, string> = Object.fromEntries(narrativeMap)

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
    />
  )
}
