import { describe, expect, it } from 'vitest'
import { isOffline, offlineTreatment } from './offline-policy'

describe('isOffline', () => {
  it('bağlantı yoksa çevrimdışı', () => {
    expect(isOffline(false, null)).toBe(true)
    expect(isOffline(false, true)).toBe(true)
  })

  it('bağlı ama internet ÇIKIŞI yoksa çevrimdışı', () => {
    // Otel portalı, kotası bitmiş hat: Wi-Fi bağlı ama internet yok.
    // Yalnız `isConnected`'e bakmak bunu "çevrimiçi" sanardı.
    expect(isOffline(true, false)).toBe(true)
  })

  it('bağlı ve internet varsa çevrimiçi', () => {
    expect(isOffline(true, true)).toBe(false)
  })

  it('durum HENÜZ BİLİNMİYORSA çevrimiçi varsayılır', () => {
    // Aksi hâlde uygulama açılışta bir an "çevrimdışı" gösterip yanıp sönerdi.
    expect(isOffline(null, null)).toBe(false)
    expect(isOffline(true, null)).toBe(false)
  })
})

describe('offlineTreatment', () => {
  it('çevrimiçiyken hiçbir uyarı yok', () => {
    expect(offlineTreatment('online-only', false)).toBe('none')
    expect(offlineTreatment('cached', false)).toBe('none')
    expect(offlineTreatment('messages', false)).toBe('none')
  })

  it('tamamen online yüzey → PANEL (Efendim 9.5)', () => {
    expect(offlineTreatment('online-only', true)).toBe('panel')
  })

  it('önbelleklenebilir yüzey → şerit, içerik kalır', () => {
    expect(offlineTreatment('cached', true)).toBe('notice')
  })

  it('MESAJLAR panel GÖSTERMEZ — 9.3 istisnası', () => {
    // Efendim onayı: "mesaj geçmişi offline okunur, gönderme pasif görünür
    // — panel çıkmaz." Bu satır o kararı kilitliyor.
    expect(offlineTreatment('messages', true)).toBe('notice')
    expect(offlineTreatment('messages', true)).not.toBe('panel')
  })
})
