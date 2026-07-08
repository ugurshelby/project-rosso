import type { Metadata } from 'next'
import { requireAuth } from '@/lib/auth'
import { getConversations, getCommentInbox } from '@/lib/social/messages'
import { MessagesClient } from './messages-client'

export const metadata: Metadata = {
  title: 'Mesajlar — Rosso',
}

// FAZ SOCIAL S5 — Mesajlar ana sayfası (sohbetler + tanışma istekleri).
//   Dashboard grubu → oturum zorunlu. Veri server'da çekilir, client'a props.
export default async function MessagesPage() {
  await requireAuth('/messages')

  const [conversations, comments] = await Promise.all([
    getConversations(),
    getCommentInbox(),
  ])

  return <MessagesClient conversations={conversations} comments={comments} />
}
