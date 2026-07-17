'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion } from 'motion/react'
import { MessageCircle, UserPlus, Check, X } from 'lucide-react'
import type {
  ConversationSummary,
  CommentInboxItem,
} from '@/lib/social/messages'
import { respondComment } from '@/lib/social/message-actions'
import styles from './messages.module.css'

const TAB_SPRING = { type: 'spring' as const, stiffness: 380, damping: 34 }

interface MessagesClientProps {
  conversations: ConversationSummary[]
  comments: CommentInboxItem[]
}

type Tab = 'chats' | 'requests'

// FAZ SOCIAL S5 — Mesajlar (Minimalism): iki sekme.
//   Sohbetler → /messages/[id] link listesi.
//   Tanışma İstekleri → comment kartları (Kabul/Reddet).
export function MessagesClient({ conversations, comments }: MessagesClientProps) {
  const [tab, setTab] = useState<Tab>('chats')

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Mesajlar</h1>
      </header>

      <div className={styles.tabs} role="tablist" aria-label="Mesaj sekmeleri">
        <button
          type="button"
          role="tab"
          id="tab-chats"
          aria-selected={tab === 'chats'}
          aria-controls="panel-chats"
          className={styles.tab}
          onClick={() => setTab('chats')}
        >
          {tab === 'chats' && (
            <motion.span
              layoutId="messages-tab-indicator"
              className={styles.tabIndicator}
              transition={TAB_SPRING}
              aria-hidden
            />
          )}
          <MessageCircle size={16} strokeWidth={1.5} className={styles.tabIcon} />
          <span className={styles.tabLabel}>Sohbetler</span>
        </button>
        <button
          type="button"
          role="tab"
          id="tab-requests"
          aria-selected={tab === 'requests'}
          aria-controls="panel-requests"
          className={styles.tab}
          onClick={() => setTab('requests')}
        >
          {tab === 'requests' && (
            <motion.span
              layoutId="messages-tab-indicator"
              className={styles.tabIndicator}
              transition={TAB_SPRING}
              aria-hidden
            />
          )}
          <UserPlus size={16} strokeWidth={1.5} className={styles.tabIcon} />
          <span className={styles.tabLabel}>Tanışma İstekleri</span>
          {comments.length > 0 && (
            <span className={styles.badge} aria-label={`${comments.length} bekleyen istek`}>
              {comments.length}
            </span>
          )}
        </button>
      </div>

      {tab === 'chats' ? (
        <section id="panel-chats" role="tabpanel" aria-labelledby="tab-chats">
          <ConversationList conversations={conversations} />
        </section>
      ) : (
        <section id="panel-requests" role="tabpanel" aria-labelledby="tab-requests">
          <CommentInbox comments={comments} />
        </section>
      )}
    </main>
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

function formatWhen(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  const now = new Date()
  const sameDay = d.toDateString() === now.toDateString()
  if (sameDay) {
    return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
  }
  return d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' })
}

function ConversationList({
  conversations,
}: {
  conversations: ConversationSummary[]
}) {
  if (conversations.length === 0) {
    return (
      <p className={styles.empty}>
        Henüz sohbet yok. Karşılıklı takip ya da kabul edilmiş bir tanışma isteği
        bir sohbet başlatır.
      </p>
    )
  }

  return (
    <ul className={styles.list}>
      {conversations.map((c) => {
        const name = c.otherDisplayName ?? c.otherUsername ?? 'Kullanıcı'
        const preview =
          c.lastMessageBody != null
            ? (c.lastMessageMine ? 'Sen: ' : '') + c.lastMessageBody
            : 'Henüz mesaj yok'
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
                    <span className={styles.unread} aria-label={`${c.unreadCount} okunmamış`}>
                      {c.unreadCount}
                    </span>
                  )}
                  {c.status === 'ended' && (
                    <span className={styles.endedTag}>Bitti</span>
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
    return <p className={styles.empty}>Bekleyen tanışma isteği yok.</p>
  }

  return (
    <>
      {error && (
        <p className={styles.errorBanner} role="alert">
          {error}
        </p>
      )}
      <ul className={styles.list}>
        {items.map((c) => {
          const name = c.senderDisplayName ?? c.senderUsername ?? 'Kullanıcı'
          const busy = pendingId === c.id
          return (
            <li key={c.id} className={styles.commentCard}>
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
                  <span className={styles.commentTime}>{formatWhen(c.createdAt)}</span>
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
                  Reddet
                </button>
                <button
                  type="button"
                  className={`${styles.respondBtn} ${styles.respondAccept}`}
                  onClick={() => handleRespond(c.id, true)}
                  disabled={busy}
                >
                  <Check size={16} strokeWidth={1.5} />
                  Kabul Et
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </>
  )
}
