/**
 * Tür → renk gradyanı paleti — kanonik, tek kaynak (2026-07-14).
 *
 * Önceden `ProfileHeader.tsx` içine gömülüydü (yalnız Living Sphere için).
 * Recap'in kart-bazlı arka plan sistemi (plan §6.1 — her kart o dönemin
 * sıralı baskın türünün paletini taşır) de aynı paleti kullanır, bu yüzden
 * ortak bir modüle çıkarıldı. design-system §6.3c'deki "GENRE_PALETTES" adı
 * kodda GENRE_GRADIENTS olarak yaşıyordu — isim burada da korundu (tutarlılık).
 */

export interface GenreGradient {
  colorTop: string
  colorBottom: string
  onTop: string // üstte metin rengi
  onBottom: string // altta metin rengi
  accentTop: string // üstte badge/ikon vurgu rengi
  accentBottom: string
}

export const GENRE_GRADIENTS: Record<string, GenreGradient> = {
  Rock: {
    colorTop: '#0A0018',
    colorBottom: '#3D00A8',
    onTop: 'rgba(255,255,255,0.95)',
    onBottom: 'rgba(255,255,255,0.92)',
    accentTop: '#B388FF',
    accentBottom: '#E0C8FF',
  },
  Metal: {
    colorTop: '#ADD8E6',
    colorBottom: '#F4F8FB',
    onTop: 'rgba(10,20,30,0.92)',
    onBottom: 'rgba(10,20,30,0.88)',
    accentTop: '#546E7A',
    accentBottom: '#37474F',
  },
  Electronic: {
    colorTop: '#00020F',
    colorBottom: '#0033AA',
    onTop: 'rgba(255,255,255,0.95)',
    onBottom: 'rgba(200,230,255,0.92)',
    accentTop: '#82B1FF',
    accentBottom: '#BBDEFB',
  },
  Classical: {
    colorTop: '#FFFFFF',
    colorBottom: '#A52A2A',
    onTop: 'rgba(30,15,10,0.90)',
    onBottom: 'rgba(255,240,230,0.95)',
    accentTop: '#5D4037',
    accentBottom: '#FFCCBC',
  },
  Folk: {
    colorTop: '#1A0800',
    colorBottom: '#8B3A00',
    onTop: 'rgba(255,230,200,0.95)',
    onBottom: 'rgba(255,210,160,0.92)',
    accentTop: '#FFCC80',
    accentBottom: '#FFE0B2',
  },
  'Hip-Hop': {
    colorTop: '#050508',
    colorBottom: '#1A1A3A',
    onTop: 'rgba(255,255,255,0.95)',
    onBottom: 'rgba(200,200,255,0.90)',
    accentTop: '#9090D0',
    accentBottom: '#C0C0FF',
  },
  Indie: {
    colorTop: '#100200',
    colorBottom: '#8B1A00',
    onTop: 'rgba(255,230,210,0.95)',
    onBottom: 'rgba(255,200,170,0.92)',
    accentTop: '#FF8A65',
    accentBottom: '#FFCCBC',
  },
  Pop: {
    colorTop: '#FFC0CB',
    colorBottom: '#D1B28F',
    onTop: 'rgba(60,10,20,0.90)',
    onBottom: 'rgba(40,20,5,0.88)',
    accentTop: '#C2185B',
    accentBottom: '#6D4C41',
  },
  'R&B': {
    colorTop: '#100018',
    colorBottom: '#6A0080',
    onTop: 'rgba(255,210,255,0.95)',
    onBottom: 'rgba(240,180,255,0.92)',
    accentTop: '#EA80FC',
    accentBottom: '#F8C8FF',
  },
  Reggae: {
    colorTop: '#001A00',
    colorBottom: '#005500',
    onTop: 'rgba(200,255,200,0.95)',
    onBottom: 'rgba(255,240,140,0.92)',
    accentTop: '#69F0AE',
    accentBottom: '#FFD740',
  },
  Jazz: {
    colorTop: '#000080',
    colorBottom: '#C4A87A',
    onTop: 'rgba(255,255,255,0.95)',
    onBottom: 'rgba(20,12,4,0.90)',
    accentTop: '#82B1FF',
    accentBottom: '#5D4037',
  },
  'Turkish Classical': {
    colorTop: '#001218',
    colorBottom: '#004455',
    onTop: 'rgba(200,240,255,0.95)',
    onBottom: 'rgba(255,210,100,0.92)',
    accentTop: '#80DEEA',
    accentBottom: '#FFD54F',
  },
  Arabesque: {
    colorTop: '#001010',
    colorBottom: '#005048',
    onTop: 'rgba(180,255,240,0.95)',
    onBottom: 'rgba(255,220,100,0.92)',
    accentTop: '#64FFDA',
    accentBottom: '#FFD740',
  },
  'Turkish Rock': {
    colorTop: '#12000A',
    colorBottom: '#6E0A38',
    onTop: 'rgba(255,200,230,0.95)',
    onBottom: 'rgba(255,180,210,0.92)',
    accentTop: '#F48FB1',
    accentBottom: '#F8C8DC',
  },
  Country: {
    colorTop: '#333333',
    colorBottom: '#FFBF00',
    onTop: 'rgba(255,245,220,0.95)',
    onBottom: 'rgba(20,12,0,0.90)',
    accentTop: '#FFF9C4',
    accentBottom: '#4E342E',
  },
  Blues: {
    colorTop: '#800000',
    colorBottom: '#0D0000',
    onTop: 'rgba(255,210,200,0.95)',
    onBottom: 'rgba(255,200,190,0.92)',
    accentTop: '#EF9A9A',
    accentBottom: '#FFCDD2',
  },
  Latin: {
    colorTop: '#D2143A',
    colorBottom: '#F3E5AB',
    onTop: 'rgba(255,240,240,0.95)',
    onBottom: 'rgba(60,20,10,0.88)',
    accentTop: '#FFCDD2',
    accentBottom: '#795548',
  },
  Alternative: {
    colorTop: '#000000',
    colorBottom: '#808080',
    onTop: 'rgba(255,255,255,0.95)',
    onBottom: 'rgba(255,255,255,0.88)',
    accentTop: '#BDBDBD',
    accentBottom: '#E0E0E0',
  },
}

export const FALLBACK_GRADIENT: GenreGradient = {
  colorTop: '#060C14',
  colorBottom: '#1B3A6B',
  onTop: 'rgba(255,255,255,0.95)',
  onBottom: 'rgba(200,220,255,0.92)',
  accentTop: '#82B1FF',
  accentBottom: '#BBDEFB',
}

export function resolveGenreGradient(genre: string | null | undefined): GenreGradient {
  if (!genre) return FALLBACK_GRADIENT
  const g = GENRE_GRADIENTS[genre.trim()]
  if (g) return g
  const lower = genre.trim().toLowerCase()
  const found = Object.entries(GENRE_GRADIENTS).find(([k]) => k.toLowerCase() === lower)
  return found ? found[1] : FALLBACK_GRADIENT
}
