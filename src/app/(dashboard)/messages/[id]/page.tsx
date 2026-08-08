import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { requireAuth } from '@/lib/auth'
import { getConversation } from '@/lib/social/messages'
import { isUuid } from '@/lib/security/route-params'
import { ChatClient } from './chat-client'

interface PageProps {
  params: Promise<{ id: string }>
}

export const metadata: Metadata = {
  title: 'Sohbet — Rosso',
}

// FAZ SOCIAL S5 — Tek sohbet sayfası (realtime).
//   Katılımcı değilsem / sohbet yoksa RLS boş döner → notFound().
export default async function ConversationPage({ params }: PageProps) {
  const { id } = await params
  if (!isUuid(id)) notFound()  // P4: geçersiz id DB'ye gitmeden 404
  await requireAuth(`/messages/${id}`)

  const conversation = await getConversation(id)
  if (!conversation) notFound()

  return <ChatClient conversation={conversation} />
}
