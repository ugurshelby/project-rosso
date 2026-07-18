import { notFound } from 'next/navigation'
import dynamic from 'next/dynamic'
import { requireAuth } from '@/lib/auth'
import { getRecapByLabel, getPeriodTasteProfile } from '@/lib/recap/read'
import { matchVibeCard } from '@/lib/vibe-cards/match'

// B2.5 (2026-07-19, gece oturumu performans turu): story-deck ağaçları
// motion/react + 17 kart bileşenini taşıyor — next/dynamic ile kendi
// chunk'larına ayrılır, diğer rotaların paylaşımlı bundle'ını şişirmezler
// (dashboard.tsx'teki HourlyBarChart/DonutChart deseniyle aynı).
const StoryDeck = dynamic(() => import('@/components/story-deck/story-deck').then(m => ({ default: m.StoryDeck })))
const YearlyStoryDeck = dynamic(() =>
  import('@/components/story-deck/yearly-story-deck').then(m => ({ default: m.YearlyStoryDeck })),
)

// Story-deck dinamik rota: /recap/[period_label]. FAZ STORY-DECK (Landmark Geometrik yön,
// Efendim onayı 2026-07-11). Backend bağlı: get_recap_by_label RPC (migration 0062) +
// Vibe Kartı sinyal eşleştirmesi (matchVibeCard, DÖNEM-BAZLI taste sinyalinden —
// 2026-07-14 Efendim kararı: "her vibe kartı recap dönemine göre seçilir, direkt
// taste profilimdekine göre değil" — global getTasteProfile artık burada KULLANILMIYOR).

interface RecapDetailPageProps {
  params: Promise<{ period_label: string }>
}

export default async function RecapDetailPage({ params }: RecapDetailPageProps) {
  const user = await requireAuth('/recap')
  const { period_label: periodLabel } = await params

  const recap = await getRecapByLabel(user.id, decodeURIComponent(periodLabel))
  if (!recap) notFound()

  const periodTasteProfile = await getPeriodTasteProfile(user.id, recap.period_start, recap.period_end)
  const vibeCardId = matchVibeCard(periodTasteProfile, `${recap.id}:${periodLabel}`)

  if (recap.period_type === 'year') {
    return <YearlyStoryDeck recap={recap} exitHref="/recap" vibeCardId={vibeCardId} />
  }

  return <StoryDeck recap={recap} exitHref="/recap" vibeCardId={vibeCardId} />
}
