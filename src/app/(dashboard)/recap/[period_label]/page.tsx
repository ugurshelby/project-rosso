import { notFound } from 'next/navigation'
import { requireAuth } from '@/lib/auth'
import { getRecapByLabel } from '@/lib/recap/read'
import { StoryDeck } from '@/components/story-deck/story-deck'

// Story-deck dinamik rota: /recap/[period_label]. FAZ STORY-DECK (Landmark Geometrik yön,
// Efendim onayı 2026-07-11). Backend tarafı (period_label ile tekil recap RPC'si) henüz
// eksik — bkz. lib/recap/read.ts getRecapByLabel yorumu.

interface RecapDetailPageProps {
  params: Promise<{ period_label: string }>
}

export default async function RecapDetailPage({ params }: RecapDetailPageProps) {
  const user = await requireAuth('/recap')
  const { period_label: periodLabel } = await params

  const recap = await getRecapByLabel(user.id, decodeURIComponent(periodLabel))
  if (!recap) notFound()

  return <StoryDeck recap={recap} exitHref="/recap" />
}
