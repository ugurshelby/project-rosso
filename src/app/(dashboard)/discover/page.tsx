import type { Metadata } from 'next'
import { requireAuth } from '@/lib/auth'
import { getMatchSlots, getSuggestions } from '@/lib/social/discover'
import { getMatchFilters } from '@/lib/social/match-filters'
import { DiscoverClient } from './discover-client'

// FAZ SOCIAL S4 — Keşif (Discover).
//   Eşleşme (günlük 5 slot) + Öneri (havuz) sekmeleri.
//   Server component: iki okuma katmanını çağırır, client'a props geçer.

export const metadata: Metadata = {
  title: 'Keşif — Rosso',
}

export default async function DiscoverPage() {
  await requireAuth('/discover')

  const [matchSlots, suggestions, filters] = await Promise.all([
    getMatchSlots(),
    getSuggestions(),
    getMatchFilters(),
  ])

  return (
    <DiscoverClient
      initialSlots={matchSlots.slots}
      initialSuggestions={suggestions.suggestions}
      initialFilters={filters}
    />
  )
}
