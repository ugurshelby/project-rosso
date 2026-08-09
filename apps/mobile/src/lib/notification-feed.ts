/**
 * Bildirim akışının SAF mantığı — RN'e bağımlı DEĞİL (§14 test kuralı).
 *
 * 🔴 NEDEN AYRI DOSYA (2026-08-10): Bu mantık `notifications.ts` içindeki
 *    hook'un gövdesindeydi; o dosya `supabase.ts` üzerinden React Native'i
 *    çekiyor ve RN'in Flow sözdizimi Node test derleyicisinde parse
 *    edilemiyor. Aynı ders `offline-policy.ts`'te bir kez yaşandı:
 *    *"§14 test kuralını bizzat çiğnedim: offline kararını NetInfo çeken
 *    dosyaya koydum, test SyntaxError ile çöktü."*
 *
 * Buradaki üç fonksiyon veri şekli alır, veri şekli döndürür — ağ yok,
 * hook yok, test edilebilir.
 */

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

/** Toplayıcının ihtiyaç duyduğu asgari sohbet şekli. */
export interface FeedConversation {
  id: string
  otherName: string | null
  lastMessageBody: string | null
  lastMessageAt: string | null
  unreadCount: number
}

/** Asgari eşleşme isteği şekli. */
export interface FeedMatchRequest {
  requestId: string
  username: string | null
  displayName: string | null
  createdAt: string
  affinityPct: number | null
}

/** Asgari tanışma isteği şekli. */
export interface FeedCommentRequest {
  commentId: string
  username: string | null
  displayName: string | null
  body: string
  createdAt: string
}

/** Görünen ad seçimi — ad yoksa kullanıcı adı, o da yoksa nötr ifade. */
export function kisiAdi(displayName: string | null, username: string | null): string {
  return displayName ?? username ?? 'Bir dinleyici'
}

/**
 * Üç kaynağı tek listede birleştirir, **yeni → eski** sıralar.
 *
 * ⚠ Okunmamışı olmayan sohbet listeye GİRMEZ: bildirim paneli "bekleyen iş"
 *   listesidir, sohbet geçmişi değil.
 */
export function buildNotificationItems(
  conversations: FeedConversation[],
  matchRequests: FeedMatchRequest[],
  commentRequests: FeedCommentRequest[],
): NotificationItem[] {
  const list: NotificationItem[] = []

  for (const c of conversations) {
    if (c.unreadCount <= 0) continue
    list.push({
      id: `msg-${c.id}`,
      kind: 'message',
      title: c.otherName ?? 'Yeni mesaj',
      body:
        c.unreadCount === 1
          ? c.lastMessageBody ?? 'Sana bir mesaj gönderdi'
          : `${c.unreadCount} okunmamış mesaj`,
      // Damga yoksa epoch: sıralamada en sona düşer ama satır kaybolmaz.
      at: c.lastMessageAt ?? new Date(0).toISOString(),
      target: 'messages',
      conversationId: c.id,
    })
  }

  for (const r of matchRequests) {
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

  for (const c of commentRequests) {
    list.push({
      id: `comment-${c.commentId}`,
      kind: 'comment-request',
      title: kisiAdi(c.displayName, c.username),
      body: c.body,
      at: c.createdAt,
      target: 'requests',
    })
  }

  // ⚠ `localeCompare` DEĞİL doğrudan karşılaştırma: ISO 8601 damgaları
  //   sözlük sırasıyla zaten kronolojik ve bu yol locale'den bağımsız.
  return list.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0))
}

/**
 * Rozet sayısı.
 *
 * ⚠ Mesajlarda **satır değil ADET** sayılır: 5 okunmamış mesajı olan tek
 *   sohbet rozete 5 yazar. Plan 9.6 rozet kuralı: *"panel kişi başına 1,
 *   Social rozeti adet sayar."* Panel tek satır gösterir ama rozet gerçek
 *   yükü söyler — bu yüzden ikisi farklı sayı verir, hata değil.
 */
export function countUnread(
  conversations: FeedConversation[],
  matchRequestCount: number,
  commentRequestCount: number,
): number {
  const mesaj = conversations.reduce((n, c) => n + (c.unreadCount ?? 0), 0)
  return mesaj + matchRequestCount + commentRequestCount
}
