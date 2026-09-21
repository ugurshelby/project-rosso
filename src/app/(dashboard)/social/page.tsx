import type { Metadata } from 'next'
import { requireAuth } from '@/lib/auth'
import { getMatchSlots, getSuggestions } from '@/lib/social/discover'
import { getMatchFilters } from '@/lib/social/match-filters'
import {
  getConversations,
  getCommentInbox,
  getMatchRequestInbox,
} from '@/lib/social/messages'
import { SocialClient } from './social-client'

export const metadata: Metadata = {
  title: 'Social',
}

export default async function SocialPage() {
  await requireAuth('/social')

  // Altı okuma paralel — hiçbiri diğerini beklemiyor (waterfall yok).
  const [matchSlots, suggestions, conversations, comments, matchRequests, matchFilters] =
    await Promise.all([
      getMatchSlots(),
      getSuggestions(),
      getConversations(),
      getCommentInbox(),
      getMatchRequestInbox(),
      getMatchFilters(),
    ])

  return (
    <SocialClient
      initialSlots={matchSlots.slots}
      initialSuggestions={suggestions.suggestions}
      conversations={conversations}
      comments={comments}
      matchRequests={matchRequests}
      matchFilters={matchFilters}
    />
  )
}
