'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { motion } from 'motion/react'
import { Heart, Inbox, MessageCircle } from 'lucide-react'
import type { DiscoverCandidate, MatchSlot } from '@/lib/social/discover'
import type {
  ConversationSummary,
  CommentInboxItem,
  MatchRequestInboxItem,
} from '@/lib/social/messages'
import { MatchTab } from './match-tab'
import type { MatchFilters } from '@/lib/social/match-filters-shared'
import { RequestsTab, ChatsTab } from './message-tabs'
import styles from './social.module.css'

/* FAZ SOSYAL-IOS: kritik sönümlü — overshoot YOK (apple-design §4:
   "damping 1.0, response 0.3–0.4"; bounce yalnız gesture momentum
   taşıdığında ve bir sekmeye dokunmak momentum taşımaz). Profil
   sayfasındaki segmented control ile aynı değer. */
import { SPRING_UI } from '@/lib/motion/apple-spring'
/**
 * `/social` kabuğu — Keşif + Mesajlar birleşti (Efendim kararı, 2026-08-07).
 *
 * Üç sekme, **her biri kendi rozetiyle**:
 *
 * | Sekme | İçerik | Rozet |
 * |---|---|---|
 * | **Eşleşme** | eşleşmeler → öneriler (alt alta) | — |
 * | **İstekler** | eşleşme istekleri → tanışma istekleri | bekleyen sayısı |
 * | **Sohbetler** | sohbet listesi | okunmamış sayısı |
 *
 * ⚠ Sekme sayısı 3 — Hick's Law. Beş ayrı görünüm üçe indirildi; ilgili
 *   olanlar aynı sekmede **alt alta bölüm** olarak duruyor.
 */
type Tab = 'match' | 'requests' | 'chats'

/** Rozet üst sınırı — 100+ şeridi taşırır. */
const BADGE_MAX = 99

export function SocialClient({
  initialSlots,
  initialSuggestions,
  conversations,
  comments,
  matchRequests,
  matchFilters,
}: {
  initialSlots: MatchSlot[]
  initialSuggestions: DiscoverCandidate[]
  conversations: ConversationSummary[]
  comments: CommentInboxItem[]
  matchRequests: MatchRequestInboxItem[]
  matchFilters: MatchFilters
}) {
  const bekleyenIstek = matchRequests.length + comments.length
  const okunmamis = conversations.reduce((n, c) => n + (c.unreadCount ?? 0), 0)

  const router = useRouter()
  const searchParams = useSearchParams()
  const urlTab = searchParams.get('tab') as Tab | null

  // Bekleyen istek varsa o sekmeyle aç — kullanıcı gelen isteği kaçırmasın.
  // (Efendim testte "gelen istek yok" sanmıştı; veri vardı, görünmüyordu.)
  const defaultTab: Tab = bekleyenIstek > 0 ? 'requests' : 'match'
  const activeTab: Tab = urlTab && ['match', 'requests', 'chats'].includes(urlTab)
    ? urlTab
    : defaultTab

  const handleTabChange = (newTab: Tab) => {
    router.replace(`/social?tab=${newTab}`, { scroll: false })
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Social</h1>
      </header>

      <div className={styles.tabs} role="tablist" aria-label="Social tabs">
        <TabButton
          id="match"
          active={activeTab === 'match'}
          onClick={() => handleTabChange('match')}
          icon={<Heart size={15} strokeWidth={1.75} aria-hidden />}
          label="Match"
        />
        <TabButton
          id="requests"
          active={activeTab === 'requests'}
          onClick={() => handleTabChange('requests')}
          icon={<Inbox size={15} strokeWidth={1.75} aria-hidden />}
          label="Requests"
          badge={bekleyenIstek}
        />
        <TabButton
          id="chats"
          active={activeTab === 'chats'}
          onClick={() => handleTabChange('chats')}
          icon={<MessageCircle size={15} strokeWidth={1.75} aria-hidden />}
          label="Chats"
          badge={okunmamis}
        />
      </div>

      {activeTab === 'match' && (
        <section id="panel-match" role="tabpanel" aria-labelledby="tab-match">
          <MatchTab
            initialSlots={initialSlots}
            initialSuggestions={initialSuggestions}
            filters={matchFilters}
          />
        </section>
      )}

      {activeTab === 'requests' && (
        <section id="panel-requests" role="tabpanel" aria-labelledby="tab-requests">
          <RequestsTab comments={comments} matchRequests={matchRequests} />
        </section>
      )}

      {activeTab === 'chats' && (
        <section id="panel-chats" role="tabpanel" aria-labelledby="tab-chats">
          <ChatsTab conversations={conversations} />
        </section>
      )}
    </main>
  )
}

function TabButton({
  id,
  active,
  onClick,
  icon,
  label,
  badge,
}: {
  id: Tab
  active: boolean
  onClick: () => void
  icon: React.ReactNode
  label: string
  badge?: number
}) {
  const rozet = badge && badge > 0 ? badge : null

  return (
    <button
      type="button"
      role="tab"
      id={`tab-${id}`}
      aria-selected={active}
      aria-controls={`panel-${id}`}
      aria-label={rozet ? `${label}, ${rozet} yeni` : label}
      className={styles.tab}
      onClick={onClick}
    >
      {active && (
        <motion.span
          layoutId="social-tab-indicator"
          className={styles.tabIndicator}
          transition={SPRING_UI}
          aria-hidden
        />
      )}
      <span className={styles.tabIcon}>{icon}</span>
      <span className={styles.tabLabel}>{label}</span>
      {rozet ? (
        <span className={styles.tabBadge} aria-hidden>
          {rozet > BADGE_MAX ? `${BADGE_MAX}+` : rozet}
        </span>
      ) : null}
    </button>
  )
}
