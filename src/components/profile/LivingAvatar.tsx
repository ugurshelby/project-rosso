'use client'

import { useReducedMotion } from 'motion/react'
import type { CSSProperties } from 'react'
import styles from './LivingAvatar.module.css'

export type Mood = 'Electric Indie' | 'Midnight Jazz' | 'Neon Pop' | 'Lo-fi Dawn'

interface Palette {
  bg: string
  blobA: string
  blobB: string
  blobC: string
  glow: string
}

/** Mood → renk paleti (geriye dönük uyumluluk için) */
export const PALETTES: Record<Mood, Palette> = {
  'Electric Indie': {
    bg: '#0E0E0E',
    blobA: '#FFB000',
    blobB: '#FF5E7E',
    blobC: '#7C3AED',
    glow: 'rgba(255, 176, 0, 0.35)',
  },
  'Midnight Jazz': {
    bg: '#0B0D12',
    blobA: '#3B82F6',
    blobB: '#1E3A8A',
    blobC: '#9333EA',
    glow: 'rgba(59, 130, 246, 0.32)',
  },
  'Neon Pop': {
    bg: '#0E0A12',
    blobA: '#F472B6',
    blobB: '#22D3EE',
    blobC: '#FACC15',
    glow: 'rgba(244, 114, 182, 0.35)',
  },
  'Lo-fi Dawn': {
    bg: '#12100C',
    blobA: '#FBBF24',
    blobB: '#FB7185',
    blobC: '#34D399',
    glow: 'rgba(251, 191, 36, 0.3)',
  },
}

/**
 * Genre → 2-color palette mapping (colour-palettes.md'den çekilen 10 palet
 * + 5 yeni palet). Her genre için: blobA = start rengi, blobB = end rengi,
 * blobC = blend tonu. bg ve glow bu 2 ana renkten türetilir.
 */
export const GENRE_PALETTES: Record<string, Palette> = {
  /* 1. Deep Ocean → Coastal Sand — elektronik, ambient */
  Electronic: {
    bg: '#050510',
    blobA: '#000080',
    blobB: '#D1B28F',
    blobC: '#5D5186',
    glow: 'rgba(0, 0, 128, 0.38)',
  },
  /* 2. Crimson Eclipse — metal, rock */
  Metal: {
    bg: '#0A0000',
    blobA: '#800000',
    blobB: '#3A0000',
    blobC: '#550000',
    glow: 'rgba(128, 0, 0, 0.45)',
  },
  /* 3. Frozen Mist — klasik müzik, enstrümantal */
  Classical: {
    bg: '#0A0E14',
    blobA: '#ADD8E6',
    blobB: '#E8F4F8',
    blobC: '#C9E6F5',
    glow: 'rgba(173, 216, 230, 0.28)',
  },
  /* 4. Earth & Stone — folk, akustik */
  Folk: {
    bg: '#130A06',
    blobA: '#A52A2A',
    blobB: '#D1B28F',
    blobC: '#BA6757',
    glow: 'rgba(165, 42, 42, 0.35)',
  },
  /* 5. Monochrome Shadow — hip-hop, rap */
  'Hip-Hop': {
    bg: '#0A0A0A',
    blobA: '#303030',
    blobB: '#808080',
    blobC: '#474747',
    glow: 'rgba(80, 80, 80, 0.40)',
  },
  /* 6. Minimal Espresso — indie, alternatif */
  Indie: {
    bg: '#0E0808',
    blobA: '#F0E0E0',
    blobB: '#A52A2A',
    blobC: '#C07676',
    glow: 'rgba(240, 224, 224, 0.22)',
  },
  /* 7. Desert Rose — pop */
  Pop: {
    bg: '#100810',
    blobA: '#FFC0CB',
    blobB: '#D1B28F',
    blobC: '#E66787',
    glow: 'rgba(255, 192, 203, 0.30)',
  },
  /* 8. Sweet Cream — R&B, soul */
  'R&B': {
    bg: '#100510',
    blobA: '#D2143A',
    blobB: '#F3E5AB',
    blobC: '#E797A4',
    glow: 'rgba(210, 20, 58, 0.32)',
  },
  /* 9. Sage & Churn — reggae, world */
  Reggae: {
    bg: '#030E03',
    blobA: '#008000',
    blobB: '#F3E5AB',
    blobC: '#66BD76',
    glow: 'rgba(0, 128, 0, 0.30)',
  },
  /* 10. Eclipse Glow — jazz */
  Jazz: {
    bg: '#0C0C08',
    blobA: '#333333',
    blobB: '#FFBF00',
    blobC: '#C4A818',
    glow: 'rgba(255, 191, 0, 0.28)',
  },
  /* 11. Amber Haze — Türk Sanat Müziği, klasik Türk */
  'Turkish Classical': {
    bg: '#0E0A04',
    blobA: '#E8820C',
    blobB: '#D1B28F',
    blobC: '#C4913A',
    glow: 'rgba(232, 130, 12, 0.32)',
  },
  /* 12. Midnight Teal — arabesk */
  Arabesque: {
    bg: '#020E0E',
    blobA: '#005F5F',
    blobB: '#C4913A',
    blobC: '#1A6E6E',
    glow: 'rgba(0, 95, 95, 0.38)',
  },
  /* 13. Dusty Rose — Anadolu Rock, Türk Rock */
  'Turkish Rock': {
    bg: '#100C10',
    blobA: '#8B2252',
    blobB: '#E8A0B0',
    blobC: '#C44878',
    glow: 'rgba(139, 34, 82, 0.38)',
  },
  /* 14. Velvet Violet — punk, grunge */
  Rock: {
    bg: '#0A0814',
    blobA: '#4B0082',
    blobB: '#C0B0FF',
    blobC: '#7C3AED',
    glow: 'rgba(75, 0, 130, 0.40)',
  },
  /* 15. Warm Smoke — country, bluegrass */
  Country: {
    bg: '#0E0C08',
    blobA: '#8B6914',
    blobB: '#E8D08C',
    blobC: '#C4A850',
    glow: 'rgba(139, 105, 20, 0.35)',
  },
}

/** Normalize genre string to palette key (case/spacing insensitive) */
export function resolveGenrePalette(genre: string | null | undefined): Palette {
  if (!genre) return PALETTES['Lo-fi Dawn']
  const normalized = genre.trim()
  if (GENRE_PALETTES[normalized]) return GENRE_PALETTES[normalized]
  const lower = normalized.toLowerCase()
  const found = Object.entries(GENRE_PALETTES).find(([k]) =>
    k.toLowerCase() === lower
  )
  if (found) return found[1]
  return PALETTES['Lo-fi Dawn']
}

interface LivingAvatarProps {
  mood?: Mood
  /** Baskın kullanıcı türü — genre paleti için kullanılır (mood'dan öncelikli). */
  genre?: string | null
  /** Animasyon hızı çarpanı (0.4–2). Yüksek = daha canlı. */
  liveliness?: number
  /** Memphis dekoratif şekilleri göster. */
  showMemphis?: boolean
}

export function LivingAvatar({
  mood = 'Lo-fi Dawn',
  genre,
  liveliness = 1,
  showMemphis = false,
}: LivingAvatarProps) {
  const prefersReducedMotion = useReducedMotion()
  const palette = genre != null ? resolveGenrePalette(genre) : PALETTES[mood]
  const speed = Math.min(2.5, Math.max(0.6, liveliness))

  const style = {
    '--anim-speed': speed,
    '--avatar-bg': palette.bg,
    '--blob-a': palette.blobA,
    '--blob-b': palette.blobB,
    '--blob-c': palette.blobC,
    '--glow': palette.glow,
  } as CSSProperties

  const label = genre ?? mood

  return (
    <div
      className={styles.avatar}
      style={style}
      role="img"
      aria-label={`Müzik kimliği görseli — ${label}`}
    >
      <div className={styles.orb} aria-hidden>
        <span className={`${styles.blob} ${styles.blobA}`} />
        <span className={`${styles.blob} ${styles.blobB}`} />
        <span className={`${styles.blob} ${styles.blobC}`} />
      </div>
      <span className={styles.glow} aria-hidden />
      <span className={styles.rim} aria-hidden />

      {showMemphis && !prefersReducedMotion && (
        <>
          <span className={`${styles.memphis} ${styles.mem1}`} aria-hidden />
          <span className={`${styles.memphis} ${styles.mem2}`} aria-hidden />
        </>
      )}

      <span className={styles.moodLabel} aria-hidden>
        <span className={styles.moodDot} />
        {label}
      </span>
    </div>
  )
}
