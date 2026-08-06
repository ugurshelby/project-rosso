import type { Metadata } from 'next'
import { requireAuth } from '@/lib/auth'
import {
  getConversations,
  getCommentInbox,
  getMatchRequestInbox,
} from '@/lib/social/messages'
import { MessagesClient } from './messages-client'

export const metadata: Metadata = {
  title: 'Mesajlar — Rosso',
}

// FAZ SOCIAL S5 — Mesajlar ana sayfası (sohbetler + iki istek türü).
//   Dashboard grubu → oturum zorunlu. Veri server'da çekilir, client'a props.
// ⚠ `getMatchRequestInbox` 0247'de eklendi: Keşfet'ten gelen istekler
//   (`match_requests`) hiçbir ekranda okunmuyordu.
export default async function MessagesPage() {
  await requireAuth('/messages')

  const [conversations, comments, matchRequests] = await Promise.all([
    getConversations(),
    getCommentInbox(),
    getMatchRequestInbox(),
  ])

  return (
    <MessagesClient
      conversations={conversations}
      comments={comments}
      matchRequests={matchRequests}
    />
  )
}
