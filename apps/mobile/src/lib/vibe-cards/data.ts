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
  'night-melancholist': { id: 'night-melancholist', nameTr: 'Gece Melankolisti', nameEn: 'Night Melancholist' },
  'synthwave-romantic': { id: 'synthwave-romantic', nameTr: 'Synthwave Romantiği', nameEn: 'Synthwave Romantic' },
  'twilight-seeker': { id: 'twilight-seeker', nameTr: 'Alacakaranlık Avcısı', nameEn: 'Twilight Seeker' },
  'neon-drifter': { id: 'neon-drifter', nameTr: 'Neon Yolcusu', nameEn: 'Neon Drifter' },
  'analog-collector': { id: 'analog-collector', nameTr: 'Analog Koleksiyoncusu', nameEn: 'Analog Collector' },
  'quiet-minimalist': { id: 'quiet-minimalist', nameTr: 'Sessiz Minimalist', nameEn: 'Quiet Minimalist' },
  firehearted: { id: 'firehearted', nameTr: 'Ateş Ruhlu', nameEn: 'Firehearted' },
  'memory-collector': { id: 'memory-collector', nameTr: 'Anı Koleksiyoncusu', nameEn: 'Memory Collector' },
  stormbearer: { id: 'stormbearer', nameTr: 'Fırtına Taşıyan', nameEn: 'Stormbearer' },
  'light-chaser': { id: 'light-chaser', nameTr: 'Işık Arayıcısı', nameEn: 'Light Chaser' },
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
