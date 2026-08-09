import { describe, expect, it } from 'vitest'
import {
  buildNotificationItems,
  countUnread,
  kisiAdi,
  type FeedCommentRequest,
  type FeedConversation,
  type FeedMatchRequest,
} from './notification-feed'

/**
 * Bildirim akışı testleri — 2026-08-10.
 *
 * Panel kullanıcının "bekleyen işi"ni gösteriyor; sessizce sapması iki yönde
 * de kötü: ya gelen isteği kaçırır, ya olmayan bir iş gösterir.
 */

const sohbet = (o: Partial<FeedConversation> = {}): FeedConversation => ({
  id: 'c1',
  otherName: 'Yankı',
  lastMessageBody: 'selam',
  lastMessageAt: '2026-08-09T10:00:00.000Z',
  unreadCount: 1,
  ...o,
})

const eslesme = (o: Partial<FeedMatchRequest> = {}): FeedMatchRequest => ({
  requestId: 'm1',
  username: 'ferzan',
  displayName: 'Ferzan',
  createdAt: '2026-08-09T11:00:00.000Z',
  affinityPct: 87,
  ...o,
})

const tanisma = (o: Partial<FeedCommentRequest> = {}): FeedCommentRequest => ({
  commentId: 'k1',
  username: 'ugur',
  displayName: null,
  body: 'Aynı şarkıyı dinliyoruz',
  createdAt: '2026-08-09T09:00:00.000Z',
  ...o,
})

describe('buildNotificationItems', () => {
  it('okunmamışı OLMAYAN sohbet listeye girmez', () => {
    const r = buildNotificationItems([sohbet({ unreadCount: 0 })], [], [])
    expect(r).toHaveLength(0)
  })

  it('tek okunmamışta mesajın KENDİSİ önizlenir', () => {
    const r = buildNotificationItems([sohbet({ unreadCount: 1, lastMessageBody: 'nasılsın' })], [], [])
    expect(r[0]?.body).toBe('nasılsın')
  })

  it('birden çok okunmamışta SAYI gösterilir', () => {
    const r = buildNotificationItems([sohbet({ unreadCount: 4 })], [], [])
    expect(r[0]?.body).toBe('4 okunmamış mesaj')
  })

  it('mesaj satırı sohbete derin bağlanır', () => {
    const r = buildNotificationItems([sohbet({ id: 'abc' })], [], [])
    expect(r[0]?.conversationId).toBe('abc')
    expect(r[0]?.target).toBe('messages')
  })

  it('uyum yüzdesi varsa metne girer, yoksa nötr cümle', () => {
    const a = buildNotificationItems([], [eslesme({ affinityPct: 87 })], [])
    const b = buildNotificationItems([], [eslesme({ affinityPct: null })], [])
    expect(a[0]?.body).toContain('%87')
    expect(b[0]?.body).toBe('Sana eşleşme isteği gönderdi')
  })

  it('üç kaynak YENİ → ESKİ sıralanır', () => {
    const r = buildNotificationItems([sohbet()], [eslesme()], [tanisma()])
    // eşleşme 11:00 · sohbet 10:00 · tanışma 09:00
    expect(r.map((x) => x.kind)).toEqual(['match-request', 'message', 'comment-request'])
  })

  it('zaman damgası olmayan sohbet KAYBOLMAZ, sona düşer', () => {
    const r = buildNotificationItems(
      [sohbet({ id: 'eski', lastMessageAt: null }), sohbet({ id: 'yeni' })],
      [],
      [],
    )
    expect(r).toHaveLength(2)
    expect(r[1]?.id).toBe('msg-eski')
  })

  it('id çakışması olmaz — tür ön eki ayırır', () => {
    const r = buildNotificationItems([sohbet({ id: '1' })], [eslesme({ requestId: '1' })], [
      tanisma({ commentId: '1' }),
    ])
    expect(new Set(r.map((x) => x.id)).size).toBe(3)
  })
})

describe('countUnread — rozet', () => {
  it('mesajlarda SATIR değil ADET sayılır', () => {
    // Plan 9.6: "panel kişi başına 1, Social rozeti adet sayar."
    // Tek sohbet + 5 okunmamış → panel 1 satır, rozet 5.
    const items = buildNotificationItems([sohbet({ unreadCount: 5 })], [], [])
    expect(items).toHaveLength(1)
    expect(countUnread([sohbet({ unreadCount: 5 })], 0, 0)).toBe(5)
  })

  it('istekler adet olarak eklenir', () => {
    expect(countUnread([], 2, 3)).toBe(5)
  })

  it('hepsi boşsa 0', () => {
    expect(countUnread([], 0, 0)).toBe(0)
  })
})

describe('kisiAdi', () => {
  it('ad → kullanıcı adı → nötr sırasıyla düşer', () => {
    expect(kisiAdi('Ferzan', 'ferzan')).toBe('Ferzan')
    expect(kisiAdi(null, 'ferzan')).toBe('ferzan')
    expect(kisiAdi(null, null)).toBe('Bir dinleyici')
  })
})
