'use client'

import {
  useEffect, useRef, useState, useTransition, type FormEvent,
} from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Send, Check, CheckCheck, MoreVertical, Ban, Flag, XCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import type { ChatMessage, ConversationDetail } from '@/lib/social/messages'
import { sendMessage, endConversation, markRead } from '@/lib/social/message-actions'
import { blockUser, reportTarget } from '@/lib/social/moderation-actions'
import { REPORT_CATEGORIES } from '@/lib/social/moderation-constants'
import { DashboardTopActions } from '@/components/dashboard/dashboard-top-actions'
import { useKeyboardViewport } from '@/lib/use-keyboard-viewport'
import styles from './chat.module.css'

interface ChatClientProps {
  conversation: ConversationDetail
}

// FAZ SOCIAL S5 — Sohbet thread'i (Instagram DM tarzı + Realtime).
//   • Üst bar: tıklanabilir kullanıcı (ad+foto → /u/username) + sağ üst 3-nokta menü
//     (Engelle / Şikayet et / Sohbeti bitir).
//   • Mesaj kutusu her zaman altta sabit (mobil klavye üstü — sticky + safe-area).
//   • Realtime INSERT, markRead RPC (doğrudan UPDATE yok).
export function ChatClient({ conversation }: ChatClientProps) {
  const { id: conversationId, meId } = conversation
  const otherName = conversation.otherDisplayName ?? conversation.otherUsername ?? 'Kullanıcı'
  const router = useRouter()
  const { toast } = useToast()

  const [messages, setMessages] = useState<ChatMessage[]>(conversation.messages)
  const [status, setStatus] = useState<'active' | 'ended'>(conversation.status)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSending, startSending] = useTransition()
  const [menuOpen, setMenuOpen] = useState(false)
  const [dialog, setDialog] = useState<null | 'block' | 'report' | 'end'>(null)
  const [reportCat, setReportCat] = useState('')
  const [reportDetail, setReportDetail] = useState('')
  const [busy, startBusy] = useTransition()

  const listEndRef = useRef<HTMLDivElement | null>(null)
  const markedRef = useRef<Set<string>>(new Set())
  const menuRef = useRef<HTMLDivElement | null>(null)

  // Klavye açılınca `100dvh` yalan söyler — gerçek görünür alanı CSS'e taşı.
  useKeyboardViewport()

  // Realtime — INSERT (yeni mesaj) + UPDATE (karşı taraf okudu → tek tik çift tike döner)
  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel(`messages:${conversationId}`)
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` },
        (payload) => {
          const row = payload.new as { id: string; sender_id: string; body: string; created_at: string; read_at: string | null }
          setMessages((prev) => prev.some((m) => m.id === row.id) ? prev
            : [...prev, { id: row.id, senderId: row.sender_id, body: row.body, createdAt: row.created_at, readAt: row.read_at }])
        })
      .on('postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` },
        (payload) => {
          const row = payload.new as { id: string; read_at: string | null }
          setMessages((prev) => prev.map((m) => m.id === row.id ? { ...m, readAt: row.read_at } : m))
        })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [conversationId])

  useEffect(() => { listEndRef.current?.scrollIntoView({ block: 'end' }) }, [messages.length])

  useEffect(() => {
    const unread = messages.filter((m) => m.senderId !== meId && m.readAt == null && !markedRef.current.has(m.id))
    for (const m of unread) { markedRef.current.add(m.id); void markRead(m.id) }
  }, [messages, meId])

  // Menü dışı tıklama kapatır
  useEffect(() => {
    if (!menuOpen) return
    function onDoc(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [menuOpen])

  function handleSend(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const body = draft.trim()
    if (!body || status === 'ended') return
    setError(null)
    startSending(async () => {
      const res = await sendMessage(conversationId, body)
      if (!res.ok) { setError(res.error); return }
      setDraft('')
      setMessages((prev) => prev.some((m) => m.id === res.data.id) ? prev
        : [...prev, { id: res.data.id, senderId: meId, body, createdAt: new Date().toISOString(), readAt: null }])
    })
  }

  function doEnd() {
    startBusy(async () => {
      const res = await endConversation(conversationId)
      if (!res.ok) { toast('error', res.error); return }
      setStatus('ended'); setDialog(null); router.refresh()
      toast('success', 'Sohbet sonlandırıldı.')
    })
  }
  function doBlock() {
    startBusy(async () => {
      const res = await blockUser(conversation.otherUserId)
      if (!res.ok) { toast('error', res.error); return }
      toast('success', `${otherName} engellendi.`)
      router.push('/social')
    })
  }
  function doReport() {
    if (!reportCat) return
    startBusy(async () => {
      const res = await reportTarget({
        type: 'message',
        targetId: conversation.otherUserId,
        category: reportCat,
        detail: reportDetail || undefined,
      })
      if (!res.ok) { toast('error', res.error); return }
      setDialog(null); setReportCat(''); setReportDetail('')
      toast('success', 'Şikayetin alındı. Teşekkürler.')
    })
  }

  return (
    <div className={styles.page}>
      {/* ── Üst bar ── */}
      <header className={styles.header}>
        <Link href="/social" className={styles.back} aria-label="Sosyal'a dön">
          <ArrowLeft size={20} strokeWidth={1.5} />
        </Link>

        {conversation.otherUsername ? (
          <Link href={`/u/${conversation.otherUsername}`} className={styles.peer}>
            <PeerAvatar url={conversation.otherAvatarUrl} label={otherName.charAt(0).toUpperCase()} name={otherName} />
            <span className={styles.peerText}>
              <span className={styles.peerName}>{otherName}</span>
              <span className={styles.peerHandle}>@{conversation.otherUsername}</span>
            </span>
          </Link>
        ) : (
          <span className={styles.peer}>
            <PeerAvatar url={conversation.otherAvatarUrl} label={otherName.charAt(0).toUpperCase()} name={otherName} />
            <span className={styles.peerText}><span className={styles.peerName}>{otherName}</span></span>
          </span>
        )}

        {/* Kabuk üst şeridi bu sayfada yok — mode switch + ayarlar burada. */}
        <DashboardTopActions compact />

        {/* 3-nokta menü */}
        <div className={styles.menuWrap} ref={menuRef}>
          <button type="button" className={styles.menuBtn} aria-label="Sohbet seçenekleri"
            aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((v) => !v)}>
            <MoreVertical size={20} strokeWidth={1.5} />
          </button>
          {menuOpen && (
            <div className={styles.menu} role="menu">
              {status === 'active' && (
                <button type="button" role="menuitem" className={styles.menuItem}
                  onClick={() => { setMenuOpen(false); setDialog('end') }}>
                  <XCircle size={16} strokeWidth={1.5} />Sohbeti bitir
                </button>
              )}
              <button type="button" role="menuitem" className={styles.menuItem}
                onClick={() => { setMenuOpen(false); setDialog('report') }}>
                <Flag size={16} strokeWidth={1.5} />Şikayet et
              </button>
              <button type="button" role="menuitem" className={`${styles.menuItem} ${styles.menuItemDanger}`}
                onClick={() => { setMenuOpen(false); setDialog('block') }}>
                <Ban size={16} strokeWidth={1.5} />Engelle
              </button>
            </div>
          )}
        </div>
      </header>

      {/* ── Mesaj akışı ── */}
      <div className={styles.thread}>
        {messages.length === 0 ? (
          <p className={styles.emptyThread}>Henüz mesaj yok. İlk mesajı sen yaz.</p>
        ) : (
          <ul className={styles.bubbles}>
            {messages.map((m) => {
              const mine = m.senderId === meId
              return (
                <li key={m.id} className={`${styles.bubbleRow} ${mine ? styles.bubbleRowMine : ''}`}>
                  <div className={`${styles.bubble} ${mine ? styles.bubbleMine : styles.bubbleOther}`}>
                    <span className={styles.bubbleBody}>{m.body}</span>
                    <span className={styles.bubbleMeta}>
                      <time dateTime={m.createdAt}>{formatTime(m.createdAt)}</time>
                      {mine && (
                        <span className={styles.tick} role="img" aria-label={m.readAt ? 'Okundu' : 'İletildi'}>
                          {m.readAt ? <CheckCheck size={13} strokeWidth={2} /> : <Check size={13} strokeWidth={2} />}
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

      {error && <p className={styles.error} role="alert">{error}</p>}

      {/* ── Mesaj kutusu (her zaman altta sabit) ── */}
      {status === 'ended' ? (
        <p className={styles.endedNote}>Bu sohbet sonlandırıldı.</p>
      ) : (
        <form className={styles.composer} onSubmit={handleSend}>
          <textarea className={styles.input} value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit() }
            }}
            onFocus={() => {
              // Klavye açılırken viewport küçülür; son mesaj görünür kalsın.
              // Tek kare yetmiyor — klavye animasyonu bitince tekrar dene.
              listEndRef.current?.scrollIntoView({ block: 'end' })
              window.setTimeout(() => listEndRef.current?.scrollIntoView({ block: 'end' }), 300)
            }}
            placeholder="Mesaj yaz…" rows={1} maxLength={2000} aria-label="Mesaj metni" />
          <button type="submit" className={styles.sendBtn}
            disabled={isSending || draft.trim().length === 0} aria-label="Gönder">
            <Send size={18} strokeWidth={1.5} />
          </button>
        </form>
      )}

      {/* ── Sohbeti bitir onayı ── */}
      <Modal open={dialog === 'end'} onClose={() => setDialog(null)} title="Sohbeti bitir">
        <p className={styles.dialogText}>Bu sohbeti sonlandırmak istediğine emin misin? Mesajlar kalır ama yeni mesaj gönderilemez.</p>
        <div className={styles.dialogActions}>
          <Button variant="ghost" onClick={() => setDialog(null)}>Vazgeç</Button>
          <Button variant="primary" onClick={doEnd} loading={busy}>Sohbeti bitir</Button>
        </div>
      </Modal>

      {/* ── Engelle onayı ── */}
      <Modal open={dialog === 'block'} onClose={() => setDialog(null)} title={`${otherName} engellensin mi?`}>
        <p className={styles.dialogText}>Engellersen karşılıklı takip kaldırılır ve birbirinize mesaj gönderemezsiniz.</p>
        <div className={styles.dialogActions}>
          <Button variant="ghost" onClick={() => setDialog(null)}>Vazgeç</Button>
          <Button variant="danger" onClick={doBlock} loading={busy}>Engelle</Button>
        </div>
      </Modal>

      {/* ── Şikayet ── */}
      <Modal open={dialog === 'report'} onClose={() => setDialog(null)} title={`${otherName} şikayet et`}>
        <div className={styles.reportCats}>
          {REPORT_CATEGORIES.map((cat) => (
            <button key={cat.value} type="button"
              className={`${styles.reportCat} ${reportCat === cat.value ? styles.reportCatActive : ''}`}
              onClick={() => setReportCat(cat.value)} aria-pressed={reportCat === cat.value}>
              {cat.label}
            </button>
          ))}
        </div>
        <textarea className={styles.reportDetail} value={reportDetail}
          onChange={(e) => setReportDetail(e.target.value.slice(0, 500))}
          rows={3} placeholder="Eklemek istediğin detay (opsiyonel)" aria-label="Şikayet detayı" />
        <div className={styles.dialogActions}>
          <Button variant="ghost" onClick={() => setDialog(null)}>Vazgeç</Button>
          <Button variant="primary" onClick={doReport} loading={busy} disabled={!reportCat || busy}>Gönder</Button>
        </div>
      </Modal>
    </div>
  )
}

function PeerAvatar({ url, label, name }: { url: string | null; label: string; name: string }) {
  return (
    <span className={styles.peerAvatar}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={name} className={styles.peerAvatarImg} draggable={false} />
      ) : (
        <span className={styles.peerAvatarFallback} aria-hidden="true">{label}</span>
      )}
    </span>
  )
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
}
