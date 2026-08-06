/** Kalıcı React Query cache — M7 politika (token AsyncStorage'a yazılmaz). */

export const QUERY_PERSIST_KEY = 'rosso-query-cache-v1'
export const QUERY_PERSIST_MAX_AGE_MS = 24 * 60 * 60 * 1000
export const QUERY_PERSIST_THROTTLE_MS = 3000

export type QueryPersistStatus = 'pending' | 'error' | 'success'

/** Yalnız başarılı sorgular diske yazılır — hata/pending kirletmez. */
export function shouldPersistQueryState(status: QueryPersistStatus): boolean {
  return status === 'success'
}

/** Kalıcı cache'e GİRMEYEN sorgu anahtarları (oturum + özel mesaj içeriği). */
const PERSIST_BLOCKLIST = new Set(['auth', 'session', 'messages', 'conversations'])

/** Hassas anahtarlar kalıcı cache'e girmez (oturum ayrı katmanda). */
export function shouldPersistQueryKey(queryKey: readonly unknown[]): boolean {
  const head = String(queryKey[0] ?? '')
  return !PERSIST_BLOCKLIST.has(head)
}
