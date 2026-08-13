'use client'

import { useState } from 'react'
import { motion } from 'motion/react'
import { Heart, Inbox, MessageCircle } from 'lucide-react'
import type { DiscoverCandidate, MatchSlot } from '@/lib/social/discover'
import type { MatchFilters } from '@/lib/social/match-filters'
import type {
  ConversationSummary,
  CommentInboxItem,
  MatchRequestInboxItem,
} from '@/lib/social/messages'
import { MatchTab } from './match-tab'
import { RequestsTab, ChatsTab } from './message-tabs'
import styles from './social.module.css'

/* FAZ SOSYAL-IOS: kritik sönümlü — overshoot YOK (apple-design §4:
   "damping 1.0, response 0.3–0.4"; bounce yalnız gesture momentum
   taşıdığında ve bir sekmeye dokunmak momentum taşımaz). Profil
   sayfasındaki segmented control ile aynı değer. */
const TAB_SPRING = { type: 'spring' as const, bounce: 0, duration: 0.35 }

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
  initialFilters,
  conversations,
  comments,
  matchRequests,
}: {
  initialSlots: MatchSlot[]
  initialSuggestions: DiscoverCandidate[]
  initialFilters: MatchFilters
  conversations: ConversationSummary[]
  comments: CommentInboxItem[]
  matchRequests: MatchRequestInboxItem[]
}) {
  const bekleyenIstek = matchRequests.length + comments.length
  const okunmamis = conversations.reduce((n, c) => n + (c.unreadCount ?? 0), 0)

  // Bekleyen istek varsa o sekmeyle aç — kullanıcı gelen isteği kaçırmasın.
  // (Efendim testte "gelen istek yok" sanmıştı; veri vardı, görünmüyordu.)
  const [tab, setTab] = useState<Tab>(bekleyenIstek > 0 ? 'requests' : 'match')

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Sosyal</h1>
      </header>

      <div className={styles.tabs} role="tablist" aria-label="Sosyal sekmeleri">
        <TabButton
          id="match"
          active={tab === 'match'}
          onClick={() => setTab('match')}
          icon={<Heart size={15} strokeWidth={1.75} aria-hidden />}
          label="Eşleşme"
        />
        <TabButton
          id="requests"
          active={tab === 'requests'}
          onClick={() => setTab('requests')}
          icon={<Inbox size={15} strokeWidth={1.75} aria-hidden />}
          label="İstekler"
          badge={bekleyenIstek}
        />
        <TabButton
          id="chats"
          active={tab === 'chats'}
          onClick={() => setTab('chats')}
          icon={<MessageCircle size={15} strokeWidth={1.75} aria-hidden />}
          label="Sohbetler"
          badge={okunmamis}
        />
      </div>

      {tab === 'match' && (
        <section id="panel-match" role="tabpanel" aria-labelledby="tab-match">
          <MatchTab
            initialSlots={initialSlots}
            initialSuggestions={initialSuggestions}
            initialFilters={initialFilters}
          />
        </section>
      )}

      {tab === 'requests' && (
        <section id="panel-requests" role="tabpanel" aria-labelledby="tab-requests">
          <RequestsTab comments={comments} matchRequests={matchRequests} />
        </section>
      )}

      {tab === 'chats' && (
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
          transition={TAB_SPRING}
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
