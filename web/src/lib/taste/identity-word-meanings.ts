/**
 * Müzikal Kimlik — 3 Temel Eksen (Davranış · İlişki · Ritüel) karakter haritası.
 *
 * 3 eksende toplam 14 olasılık vardır ve her biri `/vibe-cards/*.webp` içindeki
 * benzersiz bir sanat eseriyle eşleştirilmiştir (tekrar yok):
 *   - Davranış (6): Deep, Explorer, Patient, Skipper, In the Flow, In Control
 *   - İlişki (3): Loyal, Come and Go, Always Forward
 *   - Ritüel (5): Dawn, Midday, Twilight, Night Owl, Constant
 */

export type IdentityAxis = 'Behavior' | 'Bond' | 'Ritual'

export type IdentityCharacterKey =
  | 'deep'
  | 'explorer'
  | 'patient'
  | 'skipper'
  | 'inTheFlow'
  | 'inControl'
  | 'loyal'
  | 'comeAndGo'
  | 'alwaysForward'
  | 'dawn'
  | 'midday'
  | 'twilight'
  | 'nightOwl'
  | 'constant'

export interface IdentityWordMeaning {
  axis: IdentityAxis
  characterKey: IdentityCharacterKey
  /** `/public/vibe-cards/<vibeArtSlug>.webp` — 14 olasılığın her biri için tekil görsel. */
  vibeArtSlug: string
  meaning: string
}

const MEANINGS = {
  Deep: {
    axis: 'Behavior' as const,
    characterKey: 'deep' as const,
    vibeArtSlug: 'analog-collector',
    meaning: 'You return to a handful of songs you love, again and again — depth is your way, not breadth.',
  },
  Explorer: {
    axis: 'Behavior' as const,
    characterKey: 'explorer' as const,
    vibeArtSlug: 'ringed-planets-moons-space',
    meaning: 'You keep looking for something new. Your library keeps growing; the familiar does not hold you long.',
  },
  Patient: {
    axis: 'Behavior' as const,
    characterKey: 'patient' as const,
    vibeArtSlug: 'floating-moss-flower-island',
    meaning: 'When a song starts, you stay until the end. Listening, not skipping, is your stance.',
  },
  Skipper: {
    axis: 'Behavior' as const,
    characterKey: 'skipper' as const,
    vibeArtSlug: 'hand-blue-light-streak',
    meaning: 'If a song does not catch you, you do not wait. Your ear is selective; your time is precious.',
  },
  'In the Flow': {
    axis: 'Behavior' as const,
    characterKey: 'inTheFlow' as const,
    vibeArtSlug: 'neon-drifter',
    meaning: 'You leave control to the shuffle. Not knowing what comes next does not bother you.',
  },
  'In Control': {
    axis: 'Behavior' as const,
    characterKey: 'inControl' as const,
    vibeArtSlug: 'cloud-spiral-staircase',
    meaning: 'You decide what plays. You build the order, the moment, the transition — you do not leave it to chance.',
  },
  Loyal: {
    axis: 'Bond' as const,
    characterKey: 'loyal' as const,
    vibeArtSlug: 'memory-collector',
    meaning: 'You are tied to the past. You have been returning to the same core for years — those songs are aging with you.',
  },
  'Come and Go': {
    axis: 'Bond' as const,
    characterKey: 'comeAndGo' as const,
    vibeArtSlug: 'pastel-valley-river-blossoms',
    meaning: 'Your roots are solid but the door is open. You make room for the new without letting go of the old — both live together.',
  },
  'Always Forward': {
    axis: 'Bond' as const,
    characterKey: 'alwaysForward' as const,
    vibeArtSlug: 'light-chaser',
    meaning: 'You keep looking for something new. You rarely look back — your music, like you, faces forward.',
  },
  Dawn: {
    axis: 'Ritual' as const,
    characterKey: 'dawn' as const,
    vibeArtSlug: 'white-pink-peony-macro',
    meaning: 'Your day begins in the morning. Music is the first sound of waking.',
  },
  Midday: {
    axis: 'Ritual' as const,
    characterKey: 'midday' as const,
    vibeArtSlug: 'warm-sunset-lake-cactus',
    meaning: 'You listen most in the middle of the day — the lunch break, the in-between, that is your rhythm.',
  },
  Twilight: {
    axis: 'Ritual' as const,
    characterKey: 'twilight' as const,
    vibeArtSlug: 'twilight-seeker',
    meaning: 'Evening is your hour. As the day ends, the music comes in.',
  },
  'Night Owl': {
    axis: 'Ritual' as const,
    characterKey: 'nightOwl' as const,
    vibeArtSlug: 'night-melancholist',
    meaning: 'You listen while the city sleeps. Night is when your truest taste shows itself.',
  },
  Constant: {
    axis: 'Ritual' as const,
    characterKey: 'constant' as const,
    vibeArtSlug: 'quiet-minimalist',
    meaning: 'You are not bound to a particular hour. Music walks with every part of your day equally.',
  },
}

/** Leftover Turkish keys from older taste identity RPCs. */
const TR_ALIASES: Record<string, keyof typeof MEANINGS> = {
  Derin: 'Deep',
  Keşfeden: 'Explorer',
  Sabırlı: 'Patient',
  Atlayan: 'Skipper',
  Akışta: 'In the Flow',
  Yöneten: 'In Control',
  Sadık: 'Loyal',
  'Gel Git': 'Come and Go',
  'Hep İleri': 'Always Forward',
  Şafakçı: 'Dawn',
  Günortası: 'Midday',
  Alacakaranlık: 'Twilight',
  'Gece Kuşu': 'Night Owl',
  Daimi: 'Constant',
}

export const IDENTITY_WORD_MEANINGS: Record<string, IdentityWordMeaning> = {
  ...MEANINGS,
  ...Object.fromEntries(
    Object.entries(TR_ALIASES).map(([tr, en]) => [tr, MEANINGS[en]]),
  ),
}

export function getIdentityWordMeaning(word: string): IdentityWordMeaning | null {
  return IDENTITY_WORD_MEANINGS[word] ?? null
}

/** Chip label: leftover Turkish keys normalize to English canonical key. */
export function displayIdentityWord(word: string): string {
  return TR_ALIASES[word] ?? word
}
