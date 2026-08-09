/**
 * Recap yıllık kapak sanat havuzu — web `src/lib/recap/cover-art.ts` portu.
 * Aynı havuz + aynı hash → web ve mobil aynı kullanıcı+yıl için aynı görsel.
 */

export const RECAP_COVER_ART_POOL = [
  'cloud-spiral-staircase',
  'floating-moss-flower-island',
  'hand-blue-light-streak',
  'pastel-pink-ringed-planet',
  'pastel-valley-river-blossoms',
  'purple-flower-red-background',
  'ringed-planets-moons-space',
  'statue-rainbow-prism',
  'twilight-terraced-hills-monolith',
  'warm-sunset-lake-cactus',
  'white-pink-peony-macro',
] as const

export type RecapCoverArtId = (typeof RECAP_COVER_ART_POOL)[number]

/** userId + periodLabel tohumuyla deterministik seçim. */
export function pickRecapCoverArt(seed: string): RecapCoverArtId {
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  }
  return RECAP_COVER_ART_POOL[hash % RECAP_COVER_ART_POOL.length]!
}

/** Tam URL — `EXPO_PUBLIC_WEB_BASE` üzerinden `public/vibe-cards/` dosyaları. */
export function recapCoverArtUri(id: RecapCoverArtId, webBase: string): string {
  // `getWebBase()` sondaki `/`'ı zaten temizliyor; bu satır ham string
  // verilen testler/çağrılar için savunma amaçlı duruyor.
  const base = webBase.replace(/\/$/, '')
  return `${base}/vibe-cards/${id}.webp`
}
