'use client'

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Send, Check, CheckCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import type { ChatMessage, ConversationDetail } from '@/lib/social/messages'
import { sendMessage, endConversation, markRead } from '@/lib/social/message-actions'
import styles from './chat.module.css'

interface ChatClientProps {
  conversation: ConversationDetail
}

// FAZ SOCIAL S5 — Sohbet thread'i (Minimalism + Supabase Realtime).
//   • Yeni mesaj: send_message (optimistic + useTransition).
//   • Canlı: messages INSERT subscription (yalnız bu conversation).
//   • Okundu: görünen karşı-taraf mesajları için markRead RPC (doğrudan UPDATE YOK).
//   • Sohbeti bitir: end_conversation → giriş kutusu kilitlenir.
export function ChatClient({ conversation }: ChatClientProps) {
  const { id: conversationId, meId } = conversation
  const otherName =
    conversation.otherDisplayName ?? conversation.otherUsername ?? 'Kullanıcı'

  const [messages, setMessages] = useState<ChatMessage[]>(conversation.messages)
  const [status, setStatus] = useState<'active' | 'ended'>(conversation.status)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSending, startSending] = useTransition()

  const listEndRef = useRef<HTMLDivElement | null>(null)
  const markedRef = useRef<Set<string>>(new Set())

  // ── Realtime: yalnız bu conversation'ın yeni mesajları ──────────────────────
  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel(`messages:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const row = payload.new as {
            id: string
            sender_id: string
            body: string
            created_at: string
            read_at: string | null
          }
          setMessages((prev) => {
            // Optimistic/çift teslim koruması: id zaten varsa ekleme.
            if (prev.some((m) => m.id === row.id)) return prev
            return [
              ...prev,
              {
                id: row.id,
                senderId: row.sender_id,
                body: row.body,
                createdAt: row.created_at,
                readAt: row.read_at,
              },
            ]
          })
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [conversationId])

  // ── Yeni mesajda en alta kaydır ─────────────────────────────────────────────
  useEffect(() => {
    listEndRef.current?.scrollIntoView({ block: 'end' })
  }, [messages.length])

  // ── Karşı tarafın okunmamış mesajlarını okundu işaretle (markRead RPC) ──────
  useEffect(() => {
    const unread = messages.filter(
      (m) => m.senderId !== meId && m.readAt == null && !markedRef.current.has(m.id),
    )
    if (unread.length === 0) return
    for (const m of unread) {
      markedRef.current.add(m.id)
      void markRead(m.id)
    }
  }, [messages, meId])

  function handleSend(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const body = draft.trim()
    if (!body || status === 'ended') return
    setError(null)

    startSending(async () => {
      const res = await sendMessage(conversationId, body)
      if (!res.ok) {
        setError(res.error)
        return
      }
      setDraft('')
      // Realtime INSERT gerçek satırı ekler; id çakışırsa çift eklenmez.
      // Yine de anında geri bildirim için optimistic satır.
      setMessages((prev) => {
        if (prev.some((m) => m.id === res.data.id)) return prev
        return [
          ...prev,
          {
            id: res.data.id,
            senderId: meId,
            body,
            createdAt: new Date().toISOString(),
            readAt: null,
          },
        ]
      })
    })
  }

  const router = useRouter()
  const [isEnding, startEnding] = useTransition()

  function handleEnd() {
    if (status === 'ended') return
    startEnding(async () => {
      const res = await endConversation(conversationId)
      if (!res.ok) {
        setError(res.error)
        return
      }
      setStatus('ended')
      router.refresh()
    })
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link href="/messages" className={styles.back} aria-label="Mesajlara dön">
          <ArrowLeft size={20} strokeWidth={1.5} />
        </Link>
        {conversation.otherUsername ? (
          <Link href={`/u/${conversation.otherUsername}`} className={styles.peer}>
            <PeerAvatar
              url={conversation.otherAvatarUrl}
              label={otherName.charAt(0).toUpperCase()}
            />
            <span className={styles.peerName}>{otherName}</span>
          </Link>
        ) : (
          <span className={styles.peer}>
            <PeerAvatar url={conversation.otherAvatarUrl} label={otherName.charAt(0).toUpperCase()} />
            <span className={styles.peerName}>{otherName}</span>
          </span>
        )}
        {status === 'active' && (
          <button
            type="button"
            className={styles.endBtn}
            onClick={handleEnd}
            disabled={isEnding}
          >
            Sohbeti bitir
          </button>
        )}
      </header>

      <div className={styles.thread}>
        {messages.length === 0 ? (
          <p className={styles.emptyThread}>
            Henüz mesaj yok. İlk mesajı sen yaz.
          </p>
        ) : (
          <ul className={styles.bubbles}>
            {messages.map((m) => {
              const mine = m.senderId === meId
              return (
                <li
                  key={m.id}
                  className={`${styles.bubbleRow} ${mine ? styles.bubbleRowMine : ''}`}
                >
                  <div className={`${styles.bubble} ${mine ? styles.bubbleMine : styles.bubbleOther}`}>
                    <span className={styles.bubbleBody}>{m.body}</span>
                    <span className={styles.bubbleMeta}>
                      <time dateTime={m.createdAt}>{formatTime(m.createdAt)}</time>
                      {mine && (
                        <span className={styles.tick} aria-label={m.readAt ? 'Okundu' : 'İletildi'}>
                          {m.readAt ? (
                            <CheckCheck size={13} strokeWidth={2} />
                          ) : (
                            <Check size={13} strokeWidth={2} />
                          )}
                        </span>
                      )}
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
        <div ref={listEndRef} />
      </div>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      {status === 'ended' ? (
        <p className={styles.endedNote}>Bu sohbet sonlandırıldı.</p>
      ) : (
        <form className={styles.composer} onSubmit={handleSend}>
          <textarea
            className={styles.input}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                e.currentTarget.form?.requestSubmit()
              }
            }}
            placeholder="Mesaj yaz…"
            rows={1}
            maxLength={2000}
            aria-label="Mesaj metni"
          />
          <button
            type="submit"
            className={styles.sendBtn}
            disabled={isSending || draft.trim().length === 0}
            aria-label="Gönder"
          >
            <Send size={18} strokeWidth={1.5} />
          </button>
        </form>
      )}
    </main>
  )
}

function PeerAvatar({ url, label }: { url: string | null; label: string }) {
  return (
    <span className={styles.peerAvatar}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className={styles.peerAvatarImg} draggable={false} />
      ) : (
        <span className={styles.peerAvatarFallback} aria-hidden="true">
          {label}
        </span>
      )}
    </span>
  )
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
  })
}
