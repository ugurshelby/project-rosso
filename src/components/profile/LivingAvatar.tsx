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
  rimColor: string
}

export const PALETTES: Record<Mood, Palette> = {
  'Electric Indie': {
    bg: '#080608',
    blobA: '#FFB000',
    blobB: '#FF5E7E',
    blobC: '#7C3AED',
    glow: 'rgba(255, 176, 0, 0.55)',
    rimColor: 'rgba(255, 176, 0, 0.18)',
  },
  'Midnight Jazz': {
    bg: '#060810',
    blobA: '#3B82F6',
    blobB: '#9333EA',
    blobC: '#1E3A8A',
    glow: 'rgba(59, 130, 246, 0.50)',
    rimColor: 'rgba(59, 130, 246, 0.18)',
  },
  'Neon Pop': {
    bg: '#08060C',
    blobA: '#F472B6',
    blobB: '#22D3EE',
    blobC: '#FACC15',
    glow: 'rgba(244, 114, 182, 0.55)',
    rimColor: 'rgba(244, 114, 182, 0.18)',
  },
  'Lo-fi Dawn': {
    bg: '#080608',
    blobA: '#F5A623',
    blobB: '#E84393',
    blobC: '#A259FF',
    glow: 'rgba(245, 166, 35, 0.55)',
    rimColor: 'rgba(245, 166, 35, 0.18)',
  },
}

export const GENRE_PALETTES: Record<string, Palette> = {
  Electronic: {
    bg: '#03030E',
    blobA: '#4040FF',
    blobB: '#D1B28F',
    blobC: '#8080FF',
    glow: 'rgba(64, 64, 255, 0.55)',
    rimColor: 'rgba(80, 80, 255, 0.20)',
  },
  Metal: {
    bg: '#080000',
    blobA: '#CC0000',
    blobB: '#FF4400',
    blobC: '#660000',
    glow: 'rgba(200, 0, 0, 0.60)',
    rimColor: 'rgba(200, 0, 0, 0.20)',
  },
  Classical: {
    bg: '#06080E',
    blobA: '#90C8E0',
    blobB: '#E8F4FF',
    blobC: '#5090B0',
    glow: 'rgba(144, 200, 224, 0.45)',
    rimColor: 'rgba(144, 200, 224, 0.18)',
  },
  Folk: {
    bg: '#0C0600',
    blobA: '#C84B00',
    blobB: '#E8C08A',
    blobC: '#8B3A00',
    glow: 'rgba(200, 75, 0, 0.50)',
    rimColor: 'rgba(200, 75, 0, 0.18)',
  },
  'Hip-Hop': {
    bg: '#060606',
    blobA: '#FFFFFF',
    blobB: '#A0A0A0',
    blobC: '#505050',
    glow: 'rgba(160, 160, 160, 0.45)',
    rimColor: 'rgba(180, 180, 180, 0.15)',
  },
  Indie: {
    bg: '#0A0505',
    blobA: '#FF8C69',
    blobB: '#C2185B',
    blobC: '#FF5722',
    glow: 'rgba(255, 140, 105, 0.52)',
    rimColor: 'rgba(255, 140, 105, 0.18)',
  },
  Pop: {
    bg: '#0A0408',
    blobA: '#FF80AB',
    blobB: '#EA80FC',
    blobC: '#FF6D00',
    glow: 'rgba(255, 128, 171, 0.55)',
    rimColor: 'rgba(255, 128, 171, 0.20)',
  },
  'R&B': {
    bg: '#08030A',
    blobA: '#E040FB',
    blobB: '#FF1744',
    blobC: '#AA00FF',
    glow: 'rgba(224, 64, 251, 0.52)',
    rimColor: 'rgba(224, 64, 251, 0.18)',
  },
  Reggae: {
    bg: '#020800',
    blobA: '#00C853',
    blobB: '#FFD600',
    blobC: '#DD2C00',
    glow: 'rgba(0, 200, 83, 0.50)',
    rimColor: 'rgba(0, 200, 83, 0.18)',
  },
  Jazz: {
    bg: '#080700',
    blobA: '#FFB300',
    blobB: '#FF6F00',
    blobC: '#E65100',
    glow: 'rgba(255, 179, 0, 0.55)',
    rimColor: 'rgba(255, 179, 0, 0.20)',
  },
  'Turkish Classical': {
    bg: '#0A0600',
    blobA: '#FF8F00',
    blobB: '#FFCA28',
    blobC: '#E65100',
    glow: 'rgba(255, 143, 0, 0.55)',
    rimColor: 'rgba(255, 143, 0, 0.20)',
  },
  Arabesque: {
    bg: '#000808',
    blobA: '#00897B',
    blobB: '#FFB300',
    blobC: '#00695C',
    glow: 'rgba(0, 137, 123, 0.52)',
    rimColor: 'rgba(0, 137, 123, 0.20)',
  },
  'Turkish Rock': {
    bg: '#080008',
    blobA: '#AD1457',
    blobB: '#F06292',
    blobC: '#880E4F',
    glow: 'rgba(173, 20, 87, 0.55)',
    rimColor: 'rgba(173, 20, 87, 0.20)',
  },
  Rock: {
    bg: '#04000A',
    blobA: '#6200EA',
    blobB: '#B388FF',
    blobC: '#AA00FF',
    glow: 'rgba(98, 0, 234, 0.58)',
    rimColor: 'rgba(98, 0, 234, 0.22)',
  },
  Country: {
    bg: '#080500',
    blobA: '#F9A825',
    blobB: '#FFF176',
    blobC: '#F57F17',
    glow: 'rgba(249, 168, 37, 0.52)',
    rimColor: 'rgba(249, 168, 37, 0.18)',
  },
}

export function resolveGenrePalette(genre: string | null | undefined): Palette {
  if (!genre) return PALETTES['Lo-fi Dawn']
  const normalized = genre.trim()
  if (GENRE_PALETTES[normalized]) return GENRE_PALETTES[normalized]
  const lower = normalized.toLowerCase()
  const found = Object.entries(GENRE_PALETTES).find(([k]) => k.toLowerCase() === lower)
  if (found) return found[1]
  return PALETTES['Lo-fi Dawn']
}

interface LivingAvatarProps {
  mood?: Mood
  genre?: string | null
  /** 0.5–2.0 arası. Default 1.0. Yüksek = daha canlı. */
  liveliness?: number
  /** Büyük dekoratif mod — hero section için */
  hero?: boolean
}

export function LivingAvatar({
  mood = 'Lo-fi Dawn',
  genre,
  liveliness = 1,
  hero = false,
}: LivingAvatarProps) {
  const prefersReducedMotion = useReducedMotion()
  const palette = genre != null ? resolveGenrePalette(genre) : PALETTES[mood]
  const speed = Math.min(2.0, Math.max(0.5, liveliness))

  const style = {
    '--sp': speed,
    '--bg': palette.bg,
    '--a': palette.blobA,
    '--b': palette.blobB,
    '--c': palette.blobC,
    '--glow': palette.glow,
    '--rim': palette.rimColor,
  } as CSSProperties

  return (
    <div
      className={`${styles.sphere} ${hero ? styles.hero : ''}`}
      style={style}
      role="img"
      aria-label={`Müzik kimliği görseli — ${genre ?? mood}`}
      aria-hidden={hero}
    >
      {/* Derin arka plan katmanı */}
      <div className={styles.depthBg} aria-hidden />

      {/* Blob'lar */}
      <div className={styles.blobLayer} aria-hidden>
        <span className={`${styles.blob} ${styles.blobA}`} />
        <span className={`${styles.blob} ${styles.blobB}`} />
        <span className={`${styles.blob} ${styles.blobC}`} />
        <span className={`${styles.blob} ${styles.blobD}`} />
      </div>

      {/* Dış parıltı halkası */}
      <div className={styles.glowRing} aria-hidden />

      {/* İç cam efekti */}
      <div className={styles.glassInner} aria-hidden />

      {/* Speküler highlight — güneş yansıması */}
      <div className={styles.specular} aria-hidden />

      {/* Çerçeve rim */}
      <div className={styles.rim} aria-hidden />

      {/* Dönen yüzey katmanı */}
      {!prefersReducedMotion && (
        <div className={styles.rotationLayer} aria-hidden>
          <span className={styles.rotA} />
          <span className={styles.rotB} />
        </div>
      )}
    </div>
  )
}
