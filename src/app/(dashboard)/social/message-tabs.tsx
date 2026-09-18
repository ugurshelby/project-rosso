'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'motion/react'
import { Check, X } from 'lucide-react'
import { springFor, SPRING_UI } from '@/lib/motion/apple-spring'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import type {
  ConversationSummary,
  CommentInboxItem,
  MatchRequestInboxItem,
} from '@/lib/social/messages'
import { respondComment, respondMatchRequest } from '@/lib/social/message-actions'
import { formatRelativeTime, formatRelativeTimeShort } from '@/lib/social/relative-time'
import styles from './message-tabs.module.css'

// FAZ SOCIAL S5 — Mesajlar (Minimalism): üç sekme.
//   Sohbetler          → /messages/[id] link listesi.
//   Tanışma İstekleri  → comment kartları (serbest metin, Kabul/Reddet).
//   Eşleşme İstekleri  → match_requests kartları (uyum skoru, Kabul/Reddet).
// ⚠ Son sekme 0247'de eklendi: Keşfet'teki "Tanış" match_requests'e yazıyordu
//   ama hiçbir ekran onu OKUMUYORDU — istekler boşluğa düşüyordu.
/**
 * **İstekler** sekmesi — üstte eşleşme istekleri, altta tanışma istekleri.
 *
 * Efendim kararı (2026-08-07): *"istekler kısmı da yine öyle, yukarda
 * eşleşme istekleri altında da tanışma istekleri."*
 *
 * ⚠ Adlandırma çözümü: "Eşleşme" sekmesi (aday havuzu) ile "Eşleşme
 *   İstekleri" (gelen istek) artık AYRI sekmelerde — karışıklık kalktı.
 */
export function RequestsTab({
  comments,
  matchRequests,
}: {
  comments: CommentInboxItem[]
  matchRequests: MatchRequestInboxItem[]
}) {
  return (
    <>
      <section className={styles.requestSection} aria-label="Match requests">
        <h2 className={styles.sectionTitle}>Match requests</h2>
        <MatchRequestInbox requests={matchRequests} />
      </section>

      <section className={styles.requestSection} aria-label="Meet requests">
        <h2 className={styles.sectionTitle}>Meet requests</h2>
        <CommentInbox comments={comments} />
      </section>
    </>
  )
}

/** **Sohbetler** sekmesi. */
export function ChatsTab({ conversations }: { conversations: ConversationSummary[] }) {
  return (
    <section aria-label="Sohbetler">
      <ConversationList conversations={conversations} />
    </section>
  )
}

function initialFor(displayName: string | null, username: string | null): string {
  const base = displayName ?? username ?? '?'
  return base.charAt(0).toUpperCase()
}

function Avatar({
  url,
  label,
}: {
  url: string | null
  label: string
}) {
  return (
    <div className={styles.avatar}>
      {url ? (
        // Private bucket signed URL — doğrudan img.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={label} className={styles.avatarImg} draggable={false} />
      ) : (
        <span className={styles.avatarFallback} aria-hidden="true">
          {label}
        </span>
      )}
    </div>
  )
}

// ⚠ Efendim'in testi (2026-08-06): eski hâli aynı gün "08.58", sonrası
// "05.08" gösteriyordu — hangi isteğin ne kadar beklediği anlaşılmıyordu.
// Artık göreli: "4 saat önce" → "2 gün önce" → "30 Temmuz".
// Sohbet listesi dar olduğu için orada kısa biçim (`3 sa`, `2 gün`).
const formatWhen = formatRelativeTimeShort

function ConversationList({
  conversations,
}: {
  conversations: ConversationSummary[]
}) {
  if (conversations.length === 0) {
    return (
      <p className={styles.empty}>
        No conversations yet. Mutual follow or an accepted meet request starts a conversation.
      </p>
    )
  }

  return (
    <ul className={styles.chatList}>
      {conversations.map((c) => {
        const name = c.otherDisplayName ?? c.otherUsername ?? 'User'
        const preview =
          c.lastMessageBody != null
            ? (c.lastMessageMine ? 'You: ' : '') + c.lastMessageBody
            : 'No messages yet'
        return (
          <li key={c.id}>
            <Link href={`/messages/${c.id}`} className={styles.row}>
              <Avatar url={c.otherAvatarUrl} label={initialFor(c.otherDisplayName, c.otherUsername)} />
              <div className={styles.rowBody}>
                <div className={styles.rowTop}>
                  <span className={styles.rowName}>{name}</span>
                  <span className={styles.rowTime}>{formatWhen(c.lastMessageAt ?? c.updatedAt)}</span>
                </div>
                <div className={styles.rowBottom}>
                  <span
                    className={`${styles.rowPreview} ${c.unreadCount > 0 ? styles.rowPreviewUnread : ''}`}
                  >
                    {preview}
                  </span>
                  {c.unreadCount > 0 && (
                    <span className={styles.unread} role="img" aria-label={`${c.unreadCount} unread`}>
                      {c.unreadCount}
                    </span>
                  )}
                  {c.status === 'ended' && (
                    <span className={styles.endedTag}>Ended</span>
                  )}
                </div>
              </div>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

function CommentInbox({ comments }: { comments: CommentInboxItem[] }) {
  const [items, setItems] = useState(comments)
  const [error, setError] = useState<string | null>(null)
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [, startTransition] = useTransition()
  const router = useRouter()
  const reduced = usePrefersReducedMotion()

  function handleRespond(commentId: string, accept: boolean) {
    setError(null)
    setPendingId(commentId)
    startTransition(async () => {
      const res = await respondComment(commentId, accept)
      if (!res.ok) {
        setError(res.error)
        setPendingId(null)
        return
      }
      // İşlenen isteği listeden çıkar.
      setItems((prev) => prev.filter((c) => c.id !== commentId))
      setPendingId(null)
      if (accept && res.data.conversationId) {
        router.push(`/messages/${res.data.conversationId}`)
      }
    })
  }

  if (items.length === 0) {
    return <p className={styles.empty}>No pending meet requests.</p>
  }

  return (
    <>
      {error && (
        <p className={styles.errorBanner} role="alert">
          {error}
        </p>
      )}
      <ul className={styles.list}>
        <AnimatePresence initial={false}>
        {items.map((c) => {
          const name = c.senderDisplayName ?? c.senderUsername ?? 'User'
          const busy = pendingId === c.id
          return (
            <motion.li
              key={c.id}
              className={styles.commentCard}
              layout
              initial={reduced ? false : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, x: -24, height: 0, marginBottom: 0, transition: { ...SPRING_UI, duration: 0.22 } }}
              transition={springFor(reduced, SPRING_UI)}
            >
              <div className={styles.commentHead}>
                <Avatar
                  url={c.senderAvatarUrl}
                  label={initialFor(c.senderDisplayName, c.senderUsername)}
                />
                <div className={styles.commentWho}>
                  {c.senderUsername ? (
                    <Link href={`/u/${c.senderUsername}`} className={styles.commentName}>
                      {name}
                    </Link>
                  ) : (
                    <span className={styles.commentName}>{name}</span>
                  )}
                  {/* Kart geniş — tam metin ("2 gün önce") sığar. */}
                  <span className={styles.commentTime}>{formatRelativeTime(c.createdAt)}</span>
                </div>
              </div>
              <p className={styles.commentBody}>{c.body}</p>
              <div className={styles.commentActions}>
                <button
                  type="button"
                  className={`${styles.respondBtn} ${styles.respondReject}`}
                  onClick={() => handleRespond(c.id, false)}
                  disabled={busy}
                >
                  <X size={16} strokeWidth={1.5} />
                  Decline
                </button>
                <button
                  type="button"
                  className={`${styles.respondBtn} ${styles.respondAccept}`}
                  onClick={() => handleRespond(c.id, true)}
                  disabled={busy}
                >
                  <Check size={16} strokeWidth={1.5} />
                  Accept
                </button>
              </div>
            </motion.li>
          )
        })}
        </AnimatePresence>
      </ul>
    </>
  )
}

/**
 * Bana gelen **eşleşme istekleri** (Keşfet "Tanış" karşılığı).
 *
 * ⚠ Bu panel 0247'ye kadar YOKTU. `match_requests` tablosuna yazılıyor ama
 * hiçbir ekranda okunmuyordu — Efendim testte "gelen istek yok" sandı, oysa
 * DB'de 3 bekleyen istek duruyordu.
 *
 * Comment kartından farkı: serbest metin yerine **uyum yüzdesi + ortak müzik**
 * gösterilir; tanışma sinyali mesaj değil, ortak zevktir.
 */
function MatchRequestInbox({ requests }: { requests: MatchRequestInboxItem[] }) {
  const router = useRouter()
  const [items, setItems] = useState(requests)
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [, startTransition] = useTransition()
  const reduced = usePrefersReducedMotion()

  function handleRespond(requestId: string, accept: boolean) {
    setError(null)
    setPendingId(requestId)
    startTransition(async () => {
      const res = await respondMatchRequest(requestId, accept)
      if (!res.ok) {
        setError(res.error)
        setPendingId(null)
        return
      }
      setItems((prev) => prev.filter((r) => r.requestId !== requestId))
      setPendingId(null)
      if (accept && res.data.conversationId) {
        router.push(`/messages/${res.data.conversationId}`)
      }
    })
  }

  if (items.length === 0) {
    return <p className={styles.empty}>No pending match requests.</p>
  }

  return (
    <>
      {error && (
        <p className={styles.errorBanner} role="alert">
          {error}
        </p>
      )}
      <ul className={styles.list}>
        <AnimatePresence initial={false}>
        {items.map((r) => {
          const name = r.senderDisplayName ?? r.senderUsername ?? 'User'
          const busy = pendingId === r.requestId
          // Ortak nadir şarkı adları — şekil Keşfet ile aynı (shared_rare).
          const rareNames = r.sharedRare
            .map((s) => (typeof s.name === 'string' ? s.name : null))
            .filter((s): s is string => Boolean(s))
            .slice(0, 3)

          return (
            <motion.li
              key={r.requestId}
              className={styles.commentCard}
              layout
              initial={reduced ? false : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, x: -24, height: 0, marginBottom: 0, transition: { ...SPRING_UI, duration: 0.22 } }}
              transition={springFor(reduced, SPRING_UI)}
            >
              <div className={styles.commentHead}>
                <Avatar
                  url={r.senderAvatarUrl}
                  label={initialFor(r.senderDisplayName, r.senderUsername)}
                />
                <div className={styles.commentWho}>
                  {r.senderUsername ? (
                    <Link href={`/u/${r.senderUsername}`} className={styles.commentName}>
                      {name}
                      {r.senderAge ? `, ${r.senderAge}` : ''}
                    </Link>
                  ) : (
                    <span className={styles.commentName}>{name}</span>
                  )}
                  <span className={styles.commentTime}>{formatRelativeTime(r.createdAt)}</span>
                </div>
                {r.affinityPct !== null && (
                  <span
                    className={styles.affinityChip}
                    role="img"
                    aria-label={`Match score %${r.affinityPct}`}
                  >
                    %{r.affinityPct}
                  </span>
                )}
              </div>

              {/* Tanışma sinyali: ortak müzik. Boşsa satır hiç basılmaz. */}
              {r.sharedTrackCount > 0 && (
                <p className={styles.matchMeta}>
                  {r.sharedTrackCount} shared tracks · {r.sharedArtistCount} shared artists
                </p>
              )}
              {rareNames.length > 0 && (
                <p className={styles.matchRare}>
                  Shared rare: {rareNames.join(' · ')}
                </p>
              )}
              {r.senderBio && <p className={styles.commentBody}>{r.senderBio}</p>}

              <div className={styles.commentActions}>
                <button
                  type="button"
                  className={`${styles.respondBtn} ${styles.respondReject}`}
                  onClick={() => handleRespond(r.requestId, false)}
                  disabled={busy}
                >
                  <X size={16} strokeWidth={1.5} />
                  Decline
                </button>
                <button
                  type="button"
                  className={`${styles.respondBtn} ${styles.respondAccept}`}
                  onClick={() => handleRespond(r.requestId, true)}
                  disabled={busy}
                >
                  <Check size={16} strokeWidth={1.5} />
                  Accept
                </button>
              </div>
            </motion.li>
          )
        })}
        </AnimatePresence>
      </ul>
    </>
  )
}
