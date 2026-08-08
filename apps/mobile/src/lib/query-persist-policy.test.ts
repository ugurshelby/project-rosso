import { describe, expect, it } from 'vitest'
import {
  QUERY_PERSIST_MAX_AGE_MS,
  shouldPersistQueryKey,
  shouldPersistQueryState,
} from './query-persist-policy'
import { PERSIST_MAX_AGE_MS, cacheFor } from './cache-policy'

describe('query-persist-policy', () => {
  it('yalnız success durumu kalıcı', () => {
    expect(shouldPersistQueryState('success')).toBe(true)
    expect(shouldPersistQueryState('error')).toBe(false)
    expect(shouldPersistQueryState('pending')).toBe(false)
  })

  it('içerik anahtarları kalıcı — offline gösterim için', () => {
    expect(shouldPersistQueryKey(['recaps', 'monthly'])).toBe(true)
    expect(shouldPersistQueryKey(['pkg', 'stats'])).toBe(true)
    expect(shouldPersistQueryKey(['playlists'])).toBe(true)
  })

  it('oturum/kimlik anahtarları kalıcı cache DIŞI', () => {
    // Eski bir oturum durumunu diskten okumak, çıkış yapmış kullanıcıyı
    // içeride sanmaya yol açardı.
    expect(shouldPersistQueryKey(['auth'])).toBe(false)
    expect(shouldPersistQueryKey(['session', 'user'])).toBe(false)
  })

  it('mesajlar ARTIK kalıcı — Efendim kararı 9.3 (2026-08-07)', () => {
    // ⚠ Bu test eskiden TERSİNİ doğruluyordu (`toBe(false)`).
    //    Karar değişti: "mesaj geçmişi offline okunur, gönderme pasif
    //    görünür — panel çıkmaz." Cihaz kilidi tek koruma katmanı.
    expect(shouldPersistQueryKey(['messages', 'conv-id'])).toBe(true)
    expect(shouldPersistQueryKey(['conversations'])).toBe(true)
  })

  it('maxAge merkezî politikadan gelir — elle sabit YOK', () => {
    // ⚠ Eskiden `24 * 60 * 60 * 1000` diye elle yazılıydı. Tip bazlı
    //    sürelere geçince (M4) 30 günlük recap önbelleği 24 saatte çöpe
    //    giderdi; bağ artık kodda ve burada korunuyor.
    expect(QUERY_PERSIST_MAX_AGE_MS).toBe(PERSIST_MAX_AGE_MS)
  })

  it('maxAge en uzun gcTime kadar — recap diske yazılabilsin', () => {
    expect(QUERY_PERSIST_MAX_AGE_MS).toBeGreaterThanOrEqual(cacheFor('frozen').gcTime)
  })
})
