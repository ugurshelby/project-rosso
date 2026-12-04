/**
 * Landing Vibe vitrini — 1:1 vibe kartları, dinamik 3-tonlu paletleri ve iki dilli bölüm metni.
 */

/** Mock kapaklar — public/vibe-cards (1:1 vibe görselleri). */
export const MOCK_COVERS = {
  vibeA: '/vibe-cards/neon-drifter.webp',
  vibeB: '/vibe-cards/synthwave-romantic.webp',
  vibeC: '/vibe-cards/stormbearer.webp',
} as const

export type VibeCardKey = 'neon-drifter' | 'synthwave-romantic' | 'stormbearer'

export type VibeShowcaseCard = {
  id: VibeCardKey
  name: string
  label: string
  cover: string
  descriptionTr: string
  descriptionEn: string
  subTagsTr: string
  subTagsEn: string
  accent: string
  /** Pencere sol üstündeki 3 nokta için aktif vibe'ın baskın 3 tonu. */
  dotColors: readonly [string, string, string]
}

export const VIBE_SHOWCASE_CARDS: readonly VibeShowcaseCard[] = [
  {
    id: 'neon-drifter',
    name: 'NEON DRIFTER',
    label: 'VIBE',
    cover: MOCK_COVERS.vibeA,
    descriptionTr: 'Geceyi synthwave’lerle yaşayan, kendi ritminden şaşmayan.',
    descriptionEn: 'Drifting through midnight synths, locked into a rhythm all its own.',
    subTagsTr: 'Gece · Synth · Tekrar',
    subTagsEn: 'Night · Synth · Loop',
    accent: '#818cf8',
    dotColors: ['#4f46e5', '#818cf8', '#c084fc'],
  },
  {
    id: 'synthwave-romantic',
    name: 'SYNTHWAVE ROMANTIC',
    label: 'VIBE',
    cover: MOCK_COVERS.vibeB,
    descriptionTr: 'Neon ışıklar, eski duygular ve bitmeyen gece sürüşleri.',
    descriptionEn: 'Neon glows, vintage longing, and endless night drives.',
    subTagsTr: 'Retro · Neon · Gece yarısı',
    subTagsEn: 'Retro · Neon · Midnight',
    accent: '#c084fc',
    dotColors: ['#38bdf8', '#c084fc', '#fb923c'],
  },
  {
    id: 'stormbearer',
    name: 'STORMBEARER',
    label: 'VIBE',
    cover: MOCK_COVERS.vibeC,
    descriptionTr: 'Güçlü baslar, ağır davullar ve içine çeken karanlık bir enerji.',
    descriptionEn: 'Heavy bass, thunderous drums, and an all-consuming gravity.',
    subTagsTr: 'Güç · Dram · Derin bas',
    subTagsEn: 'Power · Drama · Deep bass',
    accent: '#38bdf8',
    dotColors: ['#38bdf8', '#6366f1', '#e2e8f0'],
  },
] as const

export const VIBE_SECTION_COPY = {
  tr: {
    sectionTag: 'VİBE KARTLARI',
    title: 'Müziğin, seni anlatan bir karaktere dönüşür',
    lead: 'Rosso, dinleme alışkanlıklarından sana özel bir karakter çıkarır. Her vibe’ın kendi adı, tavrı ve görsel dünyası vardır.',
    label: 'VİBE',
  },
  en: {
    sectionTag: 'VIBE CARDS',
    title: 'Your music becomes a character',
    lead: "Rosso turns how you listen into a vibe that's uniquely yours. Each one comes with its own name, persona, and visual world.",
    label: 'VIBE',
  },
} as const
