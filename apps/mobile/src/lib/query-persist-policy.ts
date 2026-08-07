/**
 * Kalıcı React Query cache — hangi sorgu diske yazılır.
 *
 * ## FAZ 3 değişikliği (2026-08-07)
 *
 * **Mesajlar artık diske yazılıyor.** Efendim'in 9.3 kararı:
 * *"mesajlar offline görünsün mü → evet görülebilmeli"* + onay:
 * *"mesaj geçmişi offline okunur, gönderme pasif görünür — panel çıkmaz."*
 *
 * ⚠ Bu **eski gizlilik kararını değiştirir**. Önceden `messages` ve
 *   `conversations` bilinçli olarak blocklist'teydi. Artık cihaz kilidi tek
 *   koruma katmanı — Efendim bunu bilerek onayladı.
 *
 * **Oturum/kimlik hâlâ blocklist'te**: token'lar SecureStore'da yaşar,
 * AsyncStorage'a asla yazılmaz (§14 kırmızı çizgi).
 */

import { PERSIST_MAX_AGE_MS } from './cache-policy'

export const QUERY_PERSIST_KEY = 'rosso-query-cache-v2'

/**
 * Diskteki en eski kabul edilebilir kayıt.
 *
 * ⚠ `cache-policy.ts`'ten gelir — en uzun `gcTime` kadar (30 gün, recap için).
 *   Daha kısa olsaydı 30 günlük recap önbelleği diske hiç yazılmaz ya da
 *   erken silinirdi. Bu bağ testle korunuyor (`cache-policy.test.ts`).
 */
export const QUERY_PERSIST_MAX_AGE_MS = PERSIST_MAX_AGE_MS

export const QUERY_PERSIST_THROTTLE_MS = 3000

export type QueryPersistStatus = 'pending' | 'error' | 'success'

/** Yalnız başarılı sorgular diske yazılır — hata/pending kirletmez. */
export function shouldPersistQueryState(status: QueryPersistStatus): boolean {
  return status === 'success'
}

/**
 * Kalıcı cache'e GİRMEYEN sorgu anahtarları.
 *
 * Yalnız **oturum/kimlik** kalır: token yenilenmesi ve faz durumu her açılışta
 * taze okunmalı; eski bir oturum durumunu diskten okumak, çıkış yapmış
 * kullanıcıyı içeride sanmaya yol açardı.
 */
const PERSIST_BLOCKLIST = new Set(['auth', 'session'])

/** Hassas anahtarlar kalıcı cache'e girmez (oturum ayrı katmanda). */
export function shouldPersistQueryKey(queryKey: readonly unknown[]): boolean {
  const head = String(queryKey[0] ?? '')
  return !PERSIST_BLOCKLIST.has(head)
}
