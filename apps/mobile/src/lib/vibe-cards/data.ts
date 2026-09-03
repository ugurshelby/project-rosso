/**
 * Vibe kart sabit seti — web `src/lib/vibe-cards/data.ts` portu.
 */

export type VibeCardId =
  | 'night-melancholist'
  | 'synthwave-romantic'
  | 'twilight-seeker'
  | 'neon-drifter'
  | 'analog-collector'
  | 'quiet-minimalist'
  | 'firehearted'
  | 'memory-collector'
  | 'stormbearer'
  | 'light-chaser'

export interface VibeCard {
  id: VibeCardId
  nameTr: string
  nameEn: string
}

export const VIBE_CARDS: Record<VibeCardId, VibeCard> = {
  'night-melancholist': { id: 'night-melancholist', nameTr: 'Night Melancholist', nameEn: 'Night Melancholist' },
  'synthwave-romantic': { id: 'synthwave-romantic', nameTr: 'Synthwave Romantic', nameEn: 'Synthwave Romantic' },
  'twilight-seeker': { id: 'twilight-seeker', nameTr: 'Twilight Seeker', nameEn: 'Twilight Seeker' },
  'neon-drifter': { id: 'neon-drifter', nameTr: 'Neon Drifter', nameEn: 'Neon Drifter' },
  'analog-collector': { id: 'analog-collector', nameTr: 'Analog Collector', nameEn: 'Analog Collector' },
  'quiet-minimalist': { id: 'quiet-minimalist', nameTr: 'Quiet Minimalist', nameEn: 'Quiet Minimalist' },
  firehearted: { id: 'firehearted', nameTr: 'Firehearted', nameEn: 'Firehearted' },
  'memory-collector': { id: 'memory-collector', nameTr: 'Memory Collector', nameEn: 'Memory Collector' },
  stormbearer: { id: 'stormbearer', nameTr: 'Stormbearer', nameEn: 'Stormbearer' },
  'light-chaser': { id: 'light-chaser', nameTr: 'Light Chaser', nameEn: 'Light Chaser' },
}

export const VIBE_CARD_ORDER: VibeCardId[] = [
  'night-melancholist',
  'synthwave-romantic',
  'twilight-seeker',
  'neon-drifter',
  'analog-collector',
  'quiet-minimalist',
  'firehearted',
  'memory-collector',
  'stormbearer',
  'light-chaser',
]

export function pickVibeCardId(seed: string): VibeCardId {
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  }
  return VIBE_CARD_ORDER[hash % VIBE_CARD_ORDER.length]!
}
