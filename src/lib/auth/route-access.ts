/**
 * Korumalı (auth gerektiren) dashboard rotaları — tek kaynak.
 * Auth (`/login` vb.) ve yasal metin (`/privacy`, `/help`) public.
 * Kayıt, landing, fiyat, blog artık login'e düşer (kişisel Rosso).
 */
export const PROTECTED_PATHS = [
  '/dashboard',
  '/recap',
  '/journey',
  '/gecmis',
  '/mood',
  '/taste',
  '/playlists',
  '/migrate',
  '/settings',
  '/profile',
  '/onboarding',
  '/discover',
  '/messages',
  '/social',
] as const

/** Kişisel üründe kapanan sosyal/kayıt yüzeyleri — dashboard'a düşer. */
export const CLOSED_PERSONAL_PREFIXES = [
  '/social',
  '/messages',
  '/discover',
  '/onboarding',
  '/u',
] as const

/** Oturumsuz ziyaretçiyi login'e alan eski marketing yolları. */
export const LOGIN_ONLY_PREFIXES = ['/pricing', '/blog', '/register'] as const

/** Verilen path korumalı bir alt-ağaca mı düşüyor? */
export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  )
}

export function isClosedPersonalPath(pathname: string): boolean {
  return CLOSED_PERSONAL_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  )
}

export function isLoginOnlyPath(pathname: string): boolean {
  if (pathname === '/') return true
  return LOGIN_ONLY_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  )
}
