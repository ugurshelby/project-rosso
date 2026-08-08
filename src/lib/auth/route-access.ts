/**
 * Korumalı (auth gerektiren) dashboard rotaları — tek kaynak.
 * Marketing (`/`, `/pricing`, `/blog`) ve auth (`/login` vb.) bu listede DEĞİL → public.
 */
export const PROTECTED_PATHS = [
  '/dashboard',
  '/recap',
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
] as const

/** Verilen path korumalı bir alt-ağaca mı düşüyor? */
export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  )
}
