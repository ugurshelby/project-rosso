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

/**
 * `/social` — Keşif + Mesajlar BİRLEŞTİ (Efendim kararı, 2026-08-07).
 *
 * Eski `/discover` ve `/messages` buraya taşındı; ikisi de 301 ile
 * yönlendiriliyor. Üç sekme:
 *
 * | Sekme | Üst bölüm | Alt bölüm (kaydırınca) |
 * |---|---|---|
 * | **Eşleşme** | Günlük eşleşmeler | Öneriler |
 * | **İstekler** | Eşleşme istekleri | Tanışma istekleri |
 * | **Sohbetler** | — | — |
 *
 * ⚠ Adlandırma çözümü: "Eşleşme" (aday) ile "Eşleşme İstekleri" (gelen)
 *   artık AYRI sekmelerde — aynı sayfada yan yana durunca karışıyordu.
 *
 * Rozet: her sekme kendi bekleyen sayısını gösterir; genel rozet navbar'da.
 */
export const metadata: Metadata = {
  title: 'Sosyal — Rosso',
}

export default async function SocialPage() {
  await requireAuth('/social')

  // Altı okuma paralel — hiçbiri diğerini beklemiyor (waterfall yok).
  const [matchSlots, suggestions, filters, conversations, comments, matchRequests] =
    await Promise.all([
      getMatchSlots(),
      getSuggestions(),
      getMatchFilters(),
      getConversations(),
      getCommentInbox(),
      getMatchRequestInbox(),
    ])

  return (
    <SocialClient
      initialSlots={matchSlots.slots}
      initialSuggestions={suggestions.suggestions}
      initialFilters={filters}
      conversations={conversations}
      comments={comments}
      matchRequests={matchRequests}
    />
  )
}
