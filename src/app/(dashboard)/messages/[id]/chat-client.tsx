'use client'

import {
  useEffect, useRef, useState, useTransition, type FormEvent,
} from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowUp, Check, CheckCheck, Clock, MoreVertical, Ban, Flag, XCircle, Trash2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import type { ChatMessage, ConversationDetail } from '@/lib/social/messages'
import { sendMessage, endConversation, markRead, deleteMessage } from '@/lib/social/message-actions'
import { ActionMenu } from '@/components/ui/action-menu/action-menu'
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
  /** İyimser gönderimde henüz sunucudan onay almamış balonlar (saat ikonu). */
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set())
  const [menuOpen, setMenuOpen] = useState(false)
  /** Uzun basma / sağ tık ile seçilen KENDİ mesajım (geri alma onayı için). */
  const [geriAlinacak, setGeriAlinacak] = useState<ChatMessage | null>(null)
  const [dialog, setDialog] = useState<null | 'block' | 'report' | 'end'>(null)
  const [reportCat, setReportCat] = useState('')
  const [reportDetail, setReportDetail] = useState('')
  const [busy, startBusy] = useTransition()

  const listEndRef = useRef<HTMLDivElement | null>(null)
  const markedRef = useRef<Set<string>>(new Set())
  const menuRef = useRef<HTMLDivElement | null>(null)
  const threadRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)

  // Klavye açılınca `100dvh` yalan söyler — gerçek görünür alanı CSS'e taşı.
  useKeyboardViewport()

  /**
   * FAZ SOSYAL-IOS (2026-08-13) — otomatik büyüyen giriş alanı.
   *
   * iOS Messages'ta metin kutusu yazdıkça büyür, satır sayısı arttıkça
   * sohbet yukarı kayar. Eskiden `rows={1}` sabitti ve uzun mesaj
   * yazarken kutunun İÇİ kayıyordu — kullanıcı yazdığını göremiyordu.
   *
   * Yöntem: her değişimde yüksekliği sıfırla, `scrollHeight` kadar ver,
   * CSS `max-height` (120px) tavanı korur. Ölçüm okuması layout'u zorlar
   * ama yalnız tuş başına bir kez — pratikte fark edilmez.
   */
  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [draft])

  // Realtime — INSERT (yeni mesaj) + UPDATE (karşı taraf okudu → tek tik çift tike döner)
  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel(`messages:${conversationId}`)
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` },
        (payload) => {
          const row = payload.new as { id: string; sender_id: string; body: string; created_at: string; read_at: string | null; deleted_at: string | null }
          setMessages((prev) => prev.some((m) => m.id === row.id) ? prev
            : [...prev, { id: row.id, senderId: row.sender_id, body: row.body, createdAt: row.created_at, readAt: row.read_at, deletedAt: row.deleted_at ?? null }])
        })
      .on('postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` },
        (payload) => {
          /* `body` + `deleted_at` de dinlenir: karşı taraf mesajını geri
             aldığında ekranımda ANINDA "Bu mesaj silindi"ye dönüşsün —
             yenilemeyi beklemek, silinmiş bir metni okumaya devam etmek
             demek olurdu (migration 0277 · Ş-27). */
          const row = payload.new as {
            id: string
            read_at: string | null
            body: string
            deleted_at: string | null
          }
          setMessages((prev) =>
            prev.map((m) =>
              m.id === row.id
                ? { ...m, readAt: row.read_at, body: row.body, deletedAt: row.deleted_at ?? null }
                : m,
            ),
          )
        })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [conversationId])

  /**
   * FAZ SOSYAL-IOS — akıllı otomatik kaydırma.
   *
   * 🔴 Eski davranış her yeni mesajda KOŞULSUZ en alta atlıyordu. iOS
   * Messages'ta bu böyle DEĞİLDİR: kullanıcı geçmişi okumak için yukarı
   * kaydırmışsa, gelen mesaj onu zorla aşağı çekmez — sessizce eklenir.
   * Zorla kaydırma, okuduğun yeri kaybettirdiği için en sinir bozucu
   * sohbet hatalarından biridir.
   *
   * Kural:
   *   • Dibe yakınsan (<120px)  → yumuşak kaydır, akışı takip et.
   *   • Yukarıdaysan            → kaydırma. (Bir "yeni mesaj" göstergesi
   *     eklenebilirdi ama kapsam dışı; sessiz ekleme yine de zorla
   *     kaydırmadan iyidir.)
   *   • Mesajı SEN gönderdiysen → her hâlükârda dibe in (kendi eylemin,
   *     sonucunu görmelisin).
   *
   * İlk yüklemede `auto` (anında) kullanılır — açılışta kayan bir sohbet
   * hem yavaş hissettirir hem de `prefers-reduced-motion` ihlalidir.
   */
  const firstScrollRef = useRef(true)
  const mineJustSentRef = useRef(false)

  useEffect(() => {
    const thread = threadRef.current
    if (!thread) return

    if (firstScrollRef.current) {
      firstScrollRef.current = false
      listEndRef.current?.scrollIntoView({ block: 'end' })
      return
    }

    const distanceFromBottom =
      thread.scrollHeight - thread.scrollTop - thread.clientHeight
    const nearBottom = distanceFromBottom < 120

    if (nearBottom || mineJustSentRef.current) {
      mineJustSentRef.current = false
      listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    }
  }, [messages.length])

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

  /**
   * FAZ SOSYAL-IOS — gönderim akışı yeniden kuruldu.
   *
   * 🔴 Eski akışta kutu ancak SUNUCU CEVAP VERDİKTEN sonra temizleniyordu.
   * Yavaş bağlantıda kullanıcı yazdığı metni saniyelerce kutuda görüyor,
   * "gitti mi?" diye tekrar basıyordu. iOS Messages'ta balon PARMAK
   * KALKAR KALKMAZ görünür; ağ işi arkada döner (apple-design §1:
   * "the moment lag appears, the feeling of directness falls off a cliff").
   *
   * Yeni akış — iyimser gönderim:
   *   1. Kutu ANINDA temizlenir, balon `pending` olarak listeye girer.
   *   2. Sunucu OK → geçici balon gerçek id ile değiştirilir.
   *   3. Sunucu hata → balon listeden çıkar, metin kutuya GERİ konur
   *      (kullanıcının yazdığı asla kaybolmaz) ve hata gösterilir.
   *
   * Odak korunur: `textarea` blur edilmez, böylece mobilde klavye
   * kapanıp yeniden açılmaz (peş peşe mesaj yazmanın önündeki en büyük
   * engel buydu).
   */
  function handleSend(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const body = draft.trim()
    if (!body || status === 'ended') return
    setError(null)

    const tempId = `pending-${Date.now()}`
    const optimistic: ChatMessage = {
      id: tempId,
      senderId: meId,
      body,
      createdAt: new Date().toISOString(),
      readAt: null,
      deletedAt: null,
    }

    setDraft('')
    setMessages((prev) => [...prev, optimistic])
    setPendingIds((prev) => new Set(prev).add(tempId))
    mineJustSentRef.current = true

    startSending(async () => {
      const res = await sendMessage(conversationId, body)
      setPendingIds((prev) => {
        const next = new Set(prev)
        next.delete(tempId)
        return next
      })

      if (!res.ok) {
        // Başarısız: geçici balonu kaldır, metni kullanıcıya GERİ ver.
        setMessages((prev) => prev.filter((m) => m.id !== tempId))
        setDraft(body)
        setError(res.error)
        return
      }

      // Başarılı: geçici id gerçeğiyle değişir. Realtime aynı satırı
      // ikinci kez getirirse `some(id)` guard'ı zaten kopyayı engeller.
      setMessages((prev) =>
        prev.some((m) => m.id === res.data.id)
          ? prev.filter((m) => m.id !== tempId)
          : prev.map((m) => (m.id === tempId ? { ...m, id: res.data.id } : m)),
      )
    })
  }

  /**
   * Gönderimi geri al (Ş-27). Onay MODAL ile — bu geri alınamaz bir işlem ve
   * satır başına toast deseni (bkz. beğeni) burada yanlış olurdu: karşı taraf
   * mesajı çoktan görmüş olabilir, "5 sn içinde vazgeç" güvencesi veremeyiz.
   */
  function doDeleteMessage() {
    const hedef = geriAlinacak
    if (!hedef) return
    startBusy(async () => {
      const res = await deleteMessage(hedef.id)
      if (!res.ok) { toast('error', res.error); return }
      // İyimser değil — sunucu onayından SONRA güncelle: "silindi" yalanı olmasın.
      setMessages((prev) =>
        prev.map((m) =>
          m.id === hedef.id ? { ...m, body: '', deletedAt: new Date().toISOString() } : m,
        ),
      )
      setGeriAlinacak(null)
      toast('success', 'Mesaj geri alındı.')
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

      {/* ── Mesaj akışı ──
          FAZ SOSYAL-IOS: düz balon listesi → gruplanmış akış.
          • Gün ayıracı (bugün/dün/tarih) — iOS Messages deseni.
          • Ardışık gruplama: aynı kişinin arka arkaya mesajları sıkışır,
            yalnız SON balon kuyruk alır (bkz. `.bubbleTail`).
          • Saat + tik yalnız grubun SON balonunda — her balonda tekrar
            etmesi görsel gürültüydü. */}
      <div className={styles.thread} ref={threadRef}>
        {messages.length === 0 ? (
          <p className={styles.emptyThread}>Henüz mesaj yok. İlk mesajı sen yaz.</p>
        ) : (
          <ul className={styles.bubbles}>
            {messages.map((m, i) => {
              const mine = m.senderId === meId
              const prev = messages[i - 1]
              const next = messages[i + 1]

              const showDay = !prev || !isSameDay(prev.createdAt, m.createdAt)
              // Grup: aynı gönderen + aynı gün + 5 dakika içinde.
              const groupedWithPrev =
                !showDay && !!prev && prev.senderId === m.senderId &&
                withinMinutes(prev.createdAt, m.createdAt, 5)
              const groupedWithNext =
                !!next && next.senderId === m.senderId &&
                isSameDay(m.createdAt, next.createdAt) &&
                withinMinutes(m.createdAt, next.createdAt, 5)

              const isPending = pendingIds.has(m.id)

              return (
                <li key={m.id} className={styles.bubbleItem}>
                  {showDay && (
                    <div className={styles.dayDivider}>
                      <span>{formatDay(m.createdAt)}</span>
                    </div>
                  )}
                  <div
                    className={[
                      styles.bubbleRow,
                      mine ? styles.bubbleRowMine : '',
                      groupedWithPrev ? styles.bubbleRowGrouped : '',
                    ].filter(Boolean).join(' ')}
                  >
                    <Bubble
                      className={[
                        styles.bubble,
                        mine ? styles.bubbleMine : styles.bubbleOther,
                        // Kuyruk yalnız grubun SON balonunda.
                        !groupedWithNext ? styles.bubbleTail : '',
                        isPending ? styles.bubblePending : '',
                        m.deletedAt ? styles.bubbleDeleted : '',
                      ].filter(Boolean).join(' ')}
                      /* Geri alma yalnız KENDİ, gönderilmiş, henüz geri
                         alınmamış mesajında. Uzun basma (dokunmatik/tablet) +
                         sağ tık (desktop) aynı menüyü açar — Ş-27. */
                      onRequestDelete={
                        mine && !isPending && !m.deletedAt
                          ? () => setGeriAlinacak(m)
                          : undefined
                      }
                    >
                      <span className={styles.bubbleBody}>
                        {m.deletedAt ? (
                          <em className={styles.deletedNote}>Bu mesaj silindi</em>
                        ) : (
                          m.body
                        )}
                      </span>
                      {/* Meta yalnız grubun son balonunda. */}
                      {!groupedWithNext && (
                        <span className={styles.bubbleMeta}>
                          <time dateTime={m.createdAt}>{formatTime(m.createdAt)}</time>
                          {mine && (
                            <span
                              className={styles.tick}
                              role="img"
                              aria-label={
                                isPending ? 'Gönderiliyor' : m.readAt ? 'Okundu' : 'İletildi'
                              }
                            >
                              {isPending
                                ? <Clock size={12} strokeWidth={2} />
                                : m.readAt
                                  ? <CheckCheck size={13} strokeWidth={2} />
                                  : <Check size={13} strokeWidth={2} />}
                            </span>
                          )}
                        </span>
                      )}
                    </Bubble>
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
          <textarea
            ref={inputRef}
            className={styles.input}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              /* Masaüstü: Enter gönderir, Shift+Enter satır atlar.
                 Mobilde `enterKeyHint="send"` klavyeye "Gönder" tuşu
                 bastırır; sanal klavyede Enter zaten yeni satır üretmez,
                 form submit'e düşer. */
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                e.currentTarget.form?.requestSubmit()
              }
            }}
            onFocus={() => {
              // Klavye açılırken viewport küçülür; son mesaj görünür kalsın.
              // Tek kare yetmiyor — klavye animasyonu bitince tekrar dene.
              listEndRef.current?.scrollIntoView({ block: 'end' })
              window.setTimeout(() => listEndRef.current?.scrollIntoView({ block: 'end' }), 300)
            }}
            placeholder="Mesaj"
            rows={1}
            maxLength={2000}
            aria-label="Mesaj metni"
            /* iOS klavye ipuçları: dönüş tuşu "gönder" olur, otomatik
               büyük harf cümle başında açılır (Türkçe yazımda beklenen). */
            enterKeyHint="send"
            autoCapitalize="sentences"
          />
          <button
            type="submit"
            className={styles.sendBtn}
            disabled={isSending || draft.trim().length === 0}
            aria-label="Gönder"
          >
            <ArrowUp size={18} strokeWidth={2.5} />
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

      {/* Gönderimi geri al — uzun basma (dokunmatik) / sağ tık (desktop) ile açılır. */}
      <Modal
        open={geriAlinacak !== null}
        onClose={() => setGeriAlinacak(null)}
        title="Mesajı geri al?"
      >
        <p className={styles.dialogText}>
          Bu mesaj senden ve {otherName} tarafından görülen sohbetten kaldırılır;
          yerinde <strong>&ldquo;Bu mesaj silindi&rdquo;</strong> yazar.
          Bu işlem geri alınamaz.
        </p>
        <div className={styles.dialogActions}>
          <Button variant="ghost" onClick={() => setGeriAlinacak(null)}>Vazgeç</Button>
          <Button variant="danger" onClick={doDeleteMessage} loading={busy} disabled={busy}>
            Geri al
          </Button>
        </div>
      </Modal>
    </div>
  )
}

/**
 * Mesaj balonu — uzun basma (dokunmatik) / sağ tık (desktop) ile aksiyon menüsü.
 *
 * ⚠ Menüyü SIFIRDAN yazmıyoruz: `ActionMenu` zaten bu işi yapıyor (masaüstünde
 * açılır menü, dokunmatikte bottom sheet, uzun basma, Escape, tek-menü-açık
 * kilidi). Efendim'in kuralı: *"X gibi olsun" = X'in bileşenlerini kullan.*
 *
 * `onRequestDelete` verilmezse balon tamamen pasif kalır — başkasının mesajında,
 * gönderilmekte olan balonda ve zaten geri alınmış mesajda menü açılmaz.
 */
function Bubble({
  className,
  onRequestDelete,
  children,
}: {
  className: string
  onRequestDelete?: () => void
  children: React.ReactNode
}) {
  if (!onRequestDelete) {
    return <div className={className}>{children}</div>
  }

  return (
    <ActionMenu
      triggerLabel="Mesaj seçenekleri"
      sheetTitle="Mesaj"
      actions={[
        {
          id: 'geri-al',
          label: 'Gönderimi geri al',
          icon: <Trash2 size={16} strokeWidth={1.75} aria-hidden />,
          destructive: true,
          onSelect: onRequestDelete,
        },
      ]}
    >
      {({ ref, onClick, longPressHandlers, ...aria }) => (
        <div
          ref={ref as unknown as React.RefObject<HTMLDivElement>}
          className={className}
          role="button"
          tabIndex={0}
          {...aria}
          {...longPressHandlers}
          /* Desktop: sağ tık aynı menüyü açar (uzun basma yalnız dokunmatikte
             çalışıyor — `useLongPress` fare olaylarını bilerek yok sayıyor). */
          onContextMenu={(e) => {
            e.preventDefault()
            onClick()
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onClick()
            }
          }}
        >
          {children}
        </div>
      )}
    </ActionMenu>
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

/* ── Gruplama yardımcıları (FAZ SOSYAL-IOS) ──
   ⚠ Gün karşılaştırması YEREL takvim gününe göre yapılır — `toDateString()`
   tarayıcının saat dilimini kullanır, kullanıcı "bugün" derken bunu kastediyor.
   (Rosso'nun sunucu tarafı İstanbul gününü `rosso_bugun()` ile hesaplar; burası
   saf istemci gösterimi olduğu için yerel gün doğru ölçüdür.) */
function isSameDay(a: string, b: string): boolean {
  return new Date(a).toDateString() === new Date(b).toDateString()
}

function withinMinutes(a: string, b: string, minutes: number): boolean {
  return Math.abs(new Date(b).getTime() - new Date(a).getTime()) < minutes * 60_000
}

/** Gün ayıracı etiketi: Bugün · Dün · "12 Ağustos" (aynı yıl) · tam tarih. */
function formatDay(iso: string): string {
  const d = new Date(iso)
  const now = new Date()

  if (d.toDateString() === now.toDateString()) return 'Bugün'

  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (d.toDateString() === yesterday.toDateString()) return 'Dün'

  return d.toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    ...(d.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
  })
}
