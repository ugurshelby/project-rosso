/**
 * Bildirimler — FAZ 10.4/10.5.
 *
 * 🔴 KÖK NEDEN (K2, ölçüldü 2026-08-09): `HomeScreen.tsx:135` bildirim ikonunu
 *    `navigate('Settings')`'e bağlamıştı. Kullanıcı zile dokunuyor, Ayarlar
 *    açılıyordu. Tek satır ama güven kırıcı: uygulamanın ne yaptığını bilmediği
 *    izlenimi veriyor.
 *
 * ## Neden `notifications` TABLOSU YOK
 *
 * Ölçüldü (2026-08-09, canlı DB): `public` şemasında `notifications` adında
 * tablo **yok** — B10 bulgusu hâlâ geçerli, kalıcı bildirim altyapısı planın
 * FAZ 9.4'ünde ve **açılmadı** (M6: olay üretimi trigger mı cron mu, gruplama,
 * temizlik cron'u, realtime-vs-polling — hepsi ölçülüp karara bağlanacak).
 *
 * Bu modül o altyapıyı **taklit etmez**. Kullanıcının şu an gerçekten bekleyen
 * işlerini, halihazırda **var olan ve okunan** kaynaklardan türetir:
 *
 * | Kaynak | Ne anlatır | Nereye götürür |
 * | --- | --- | --- |
 * | `useConversations()` → `unreadCount` | okunmamış mesaj | Sohbetler |
 * | `useMatchRequests()` | gelen eşleşme isteği | İstekler |
 * | `useCommentRequests()` | gelen tanışma isteği | İstekler |
 *
 * ⚠ Bu bir "türetilmiş" listedir: okundu işareti mesajlarda gerçek
 * (`messages.read_at`), isteklerde ise **bekleyen olmak** okunmamışlığın
 * kendisidir — kullanıcı yanıtlayınca satır listeden düşer. Kalıcı tablo
 * geldiğinde bu modülün **sözleşmesi** (`NotificationItem[]`) korunur, yalnız
 * kaynağı değişir; panel ekranı yeniden yazılmaz.
 *
 * 🚫 Sahte bildirim üretilmez. Kaynak yoksa liste boştur ve panel bunu
 *    dürüstçe söyler (§8 boş durum, §19.7 "hazırlanıyor" dürüstlüğü).
 */

import { useMemo } from 'react'
import { useConversations } from './queries'
import { useCommentRequests, useMatchRequests } from './social'

/** Bildirimin hangi yüzeye götürdüğü — panel bunu rotaya çevirir. */
export type NotificationTarget = 'messages' | 'requests'

export interface NotificationItem {
  /** Kaynak + varlık id'si — liste anahtarı, kalıcı değil. */
  id: string
  kind: 'message' | 'match-request' | 'comment-request'
  title: string
  body: string
  /** ISO zaman damgası; sıralama buna göre (yeni → eski). */
  at: string
  target: NotificationTarget
  /** Sohbete doğrudan girmek için — yalnız `message` türünde dolu. */
  conversationId?: string
}

export interface NotificationFeed {
  items: NotificationItem[]
  /** Rozet sayısı — okunmamış mesaj ADEDİ + bekleyen istek adedi. */
  unreadCount: number
  isLoading: boolean
  isError: boolean
  refetch: () => void
}

/** Görünen ad seçimi — ad yoksa kullanıcı adı, o da yoksa nötr ifade. */
function kisiAdi(displayName: string | null, username: string | null): string {
  return displayName ?? username ?? 'Bir dinleyici'
}

/**
 * Bildirim akışı — üç kaynağı tek listede birleştirir.
 *
 * ⚠ Üç sorgu da **paralel** koşar (React Query her hook'u bağımsız tetikler);
 *   biri diğerinin `enabled`'ını beklemez — waterfall yok (plan 3.10).
 *
 * ⚠ Hepsi `cacheFor()` politikasıyla gelir; burada elle `staleTime` YAZILMAZ
 *   (M4 kırmızı çizgisi).
 */
export function useNotifications(): NotificationFeed {
  const conversations = useConversations()
  const matchRequests = useMatchRequests()
  const commentRequests = useCommentRequests()

  const items = useMemo<NotificationItem[]>(() => {
    const list: NotificationItem[] = []

    for (const c of conversations.data ?? []) {
      if (c.unreadCount <= 0) continue
      list.push({
        id: `msg-${c.id}`,
        kind: 'message',
        title: c.otherName ?? 'Yeni mesaj',
        body:
          c.unreadCount === 1
            ? c.lastMessageBody ?? 'Sana bir mesaj gönderdi'
            : `${c.unreadCount} okunmamış mesaj`,
        at: c.lastMessageAt ?? new Date(0).toISOString(),
        target: 'messages',
        conversationId: c.id,
      })
    }

    for (const r of matchRequests.data ?? []) {
      list.push({
        id: `match-${r.requestId}`,
        kind: 'match-request',
        title: kisiAdi(r.displayName, r.username),
        body:
          r.affinityPct !== null
            ? `Eşleşme isteği gönderdi · %${r.affinityPct} uyum`
            : 'Sana eşleşme isteği gönderdi',
        at: r.createdAt,
        target: 'requests',
      })
    }

    for (const c of commentRequests.data ?? []) {
      list.push({
        id: `comment-${c.commentId}`,
        kind: 'comment-request',
        title: kisiAdi(c.displayName, c.username),
        body: c.body,
        at: c.createdAt,
        target: 'requests',
      })
    }

    // Yeni → eski. `localeCompare` değil doğrudan karşılaştırma: ISO 8601
    // damgaları sözlük sırasıyla zaten kronolojik.
    return list.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0))
  }, [conversations.data, matchRequests.data, commentRequests.data])

  /**
   * Rozet sayısı.
   *
   * ⚠ Mesajlarda **satır değil ADET** sayılır: 5 okunmamış mesajı olan tek
   *   sohbet rozete 5 yazar. Sebep — planın 9.6 rozet kuralı: *"panel kişi
   *   başına 1, Social rozeti adet sayar"*. Panel bu yüzden tek satır gösterir
   *   ama rozet gerçek yükü söyler.
   */
  const unreadCount = useMemo(() => {
    const mesaj = (conversations.data ?? []).reduce((n, c) => n + (c.unreadCount ?? 0), 0)
    const istek = (matchRequests.data?.length ?? 0) + (commentRequests.data?.length ?? 0)
    return mesaj + istek
  }, [conversations.data, matchRequests.data, commentRequests.data])

  return {
    items,
    unreadCount,
    isLoading:
      conversations.isLoading || matchRequests.isLoading || commentRequests.isLoading,
    // ⚠ Üçünden BİRİ düşerse hata sayılır ama diğerlerinin verisi yine
    //   gösterilir — panel yarım da olsa bilgi verir, boş ekran bırakmaz.
    isError: conversations.isError && matchRequests.isError && commentRequests.isError,
    refetch: () => {
      void conversations.refetch()
      void matchRequests.refetch()
      void commentRequests.refetch()
    },
  }
}
