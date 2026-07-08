import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { requireAuth } from '@/lib/auth'
import { getConversation } from '@/lib/social/messages'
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
  await requireAuth(`/messages/${id}`)

  const conversation = await getConversation(id)
  if (!conversation) notFound()

  return <ChatClient conversation={conversation} />
}
