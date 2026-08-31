/**
 * Kişisel Rosso — tek sahip kilidi.
 *
 * `OWNER_EMAIL` ortam değişkeni (büyük/küçük harf duyarsız).
 * Testte kilit kapalıdır (yüzlerce oturum testi kırılmasın diye);
 * `OWNER_LOCK_IN_TEST=1` ile açılır.
 */

export function ownerEmail(raw = process.env.OWNER_EMAIL): string {
  return (raw ?? '').trim().toLowerCase()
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
 * - Production'da OWNER_EMAIL yoksa: kimse sahip değil (yüksek sesle kırılır).
 * - Geliştirmede OWNER_EMAIL yoksa: herkes geçer (yerel kilit unutulmasın
 *   diye panik yok; canlıda env şart).
 */
export function isOwner(
  user: { email?: string | null },
  owner = ownerEmail(),
): boolean {
  if (!ownerLockActive()) return true
  if (!owner) return process.env.NODE_ENV !== 'production'
  return emailsMatch(user.email, owner)
}
