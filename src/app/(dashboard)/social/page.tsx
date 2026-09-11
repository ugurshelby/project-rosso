import type { Metadata } from 'next'
import { requireAuth } from '@/lib/auth'
import { getMatchSlots, getSuggestions } from '@/lib/social/discover'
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

  // Beş okuma paralel — hiçbiri diğerini beklemiyor (waterfall yok).
  const [matchSlots, suggestions, conversations, comments, matchRequests] =
    await Promise.all([
      getMatchSlots(),
      getSuggestions(),
      getConversations(),
      getCommentInbox(),
      getMatchRequestInbox(),
    ])

  return (
    <SocialClient
      initialSlots={matchSlots.slots}
      initialSuggestions={suggestions.suggestions}
      conversations={conversations}
      comments={comments}
      matchRequests={matchRequests}
    />
  )
}
