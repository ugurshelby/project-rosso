import { notFound } from 'next/navigation'
import { requireAuth } from '@/lib/auth'
import { getRecapByLabel } from '@/lib/recap/read'
import { getTasteProfile } from '@/lib/analytics/taste-profile'
import { matchVibeCard } from '@/lib/vibe-cards/match'
import { StoryDeck } from '@/components/story-deck/story-deck'

// Story-deck dinamik rota: /recap/[period_label]. FAZ STORY-DECK (Landmark Geometrik yön,
// Efendim onayı 2026-07-11). Backend bağlı: get_recap_by_label RPC (migration 0062) +
// Vibe Kartı sinyal eşleştirmesi (matchVibeCard, taste profilinden).

interface RecapDetailPageProps {
  params: Promise<{ period_label: string }>
}

export default async function RecapDetailPage({ params }: RecapDetailPageProps) {
  const user = await requireAuth('/recap')
  const { period_label: periodLabel } = await params

  const recap = await getRecapByLabel(user.id, decodeURIComponent(periodLabel))
  if (!recap) notFound()

  // Vibe Kartı'nı kullanıcının taste sinyallerinden seç (profil yoksa hash fallback).
  const tasteProfile = await getTasteProfile(user.id)
  const vibeCardId = matchVibeCard(tasteProfile, user.id)

  return <StoryDeck recap={recap} exitHref="/recap" vibeCardId={vibeCardId} />
}
