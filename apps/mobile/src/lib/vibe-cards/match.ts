import { pickVibeCardId, type VibeCardId } from './data'

/** İleride `user_taste_pkg` / taste profile RPC ile genişletilecek. */
export interface TasteProfileLike {
  available?: boolean
}

/**
 * Vibe kart seçimi — profil yoksa deterministik fallback (web ile aynı).
 */
export function matchVibeCard(profile: TasteProfileLike | null, seed: string): VibeCardId {
  if (!profile?.available) return pickVibeCardId(seed)
  return pickVibeCardId(seed)
}
