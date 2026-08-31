/**
 * Kişisel Rosso — tek sahip kilidi.
 *
 * `OWNER_EMAIL` ortam değişkeni (büyük/küçük harf duyarsız).
 * Canlıda env yoksa sabit sahip adresi kullanılır (Vercel panel atlanabilir).
 * Testte kilit kapalıdır (yüzlerce oturum testi kırılmasın diye);
 * `OWNER_LOCK_IN_TEST=1` ile açılır.
 */

/** Kişisel ürün — tek sahip; env unutulursa canlıda yedek. */
const PERSONAL_OWNER_FALLBACK = 'holocraftai@gmail.com'

export function ownerEmail(raw = process.env.OWNER_EMAIL): string {
  const fromEnv = (raw ?? '').trim().toLowerCase()
  if (fromEnv) return fromEnv
  if (process.env.NODE_ENV === 'production') return PERSONAL_OWNER_FALLBACK
  return ''
}

export function ownerLockActive(): boolean {
  const test =
    process.env.VITEST === 'true' || process.env.NODE_ENV === 'test'
  if (test) return process.env.OWNER_LOCK_IN_TEST === '1'
  return true
}

export function emailsMatch(
  a: string | null | undefined,
  b: string,
): boolean {
  return (a ?? '').trim().toLowerCase() === b
}

/**
 * Bu kullanıcı sahip mi?
 *
 * - Testte (kilit kapalı): herkes sahip sayılır.
 * - Production'da OWNER_EMAIL yoksa: `PERSONAL_OWNER_FALLBACK` kullanılır.
 * - Geliştirmede OWNER_EMAIL yoksa: herkes geçer (yerel kilit unutulmasın
 *   diye panik yok).
 */
export function isOwner(
  user: { email?: string | null },
  owner = ownerEmail(),
): boolean {
  if (!ownerLockActive()) return true
  if (!owner) return process.env.NODE_ENV !== 'production'
  return emailsMatch(user.email, owner)
}
