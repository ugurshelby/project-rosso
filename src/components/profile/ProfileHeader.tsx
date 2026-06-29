'use client'

import { Share2, UserPlus, MessageSquare, Check, Moon, Sun, Sunrise, Clock, Settings } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import styles from './ProfileHeader.module.css'

// ── Genre → gradyan paleti ──────────────────────────────────────────────────
// colorTop: kartın üst kısmı, colorBottom: alt kısım
// onTop / onBottom: o bölgedeki metin/ikon rengi (kontrast garantili)
interface GenreGradient {
  colorTop: string
  colorBottom: string
  onTop: string      // üstte metin rengi
  onBottom: string   // altta metin rengi
  accentTop: string  // üstte badge/ikon vurgu rengi
  accentBottom: string
}

const GENRE_GRADIENTS: Record<string, GenreGradient> = {
  Rock: {
    colorTop: '#0A0018',
    colorBottom: '#3D00A8',
    onTop: 'rgba(255,255,255,0.95)',
    onBottom: 'rgba(255,255,255,0.92)',
    accentTop: '#B388FF',
    accentBottom: '#E0C8FF',
  },
  Metal: {
    // Frozen Mist — gümüş/krom palet: açık mavi → beyaz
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
    // Minimal Espresso — white → brown: zarif, krem, akademik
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
    // Desert Rose — pink → stone beige: parlak, enerjik, feminen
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
    // Deep Ocean — navy → stone beige: derin, sofistike, dingin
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
    // Eclipse Glow — dark gray → amber: toz, prairie, altın gün batımı
    colorTop: '#333333',
    colorBottom: '#FFBF00',
    onTop: 'rgba(255,245,220,0.95)',
    onBottom: 'rgba(20,12,0,0.90)',
    accentTop: '#FFF9C4',
    accentBottom: '#4E342E',
  },
  Blues: {
    // Crimson Eclipse — maroon → black: ağır, derin, kırık kırmızı
    colorTop: '#800000',
    colorBottom: '#0D0000',
    onTop: 'rgba(255,210,200,0.95)',
    onBottom: 'rgba(255,200,190,0.92)',
    accentTop: '#EF9A9A',
    accentBottom: '#FFCDD2',
  },
  Latin: {
    // Sweet Cream — cherry → vanilla: sıcak, enerjik, dansçı
    colorTop: '#D2143A',
    colorBottom: '#F3E5AB',
    onTop: 'rgba(255,240,240,0.95)',
    onBottom: 'rgba(60,20,10,0.88)',
    accentTop: '#FFCDD2',
    accentBottom: '#795548',
  },
  Alternative: {
    // Monochrome Shadow — black → gray: kasvetli, angular, belirsiz
    colorTop: '#000000',
    colorBottom: '#808080',
    onTop: 'rgba(255,255,255,0.95)',
    onBottom: 'rgba(255,255,255,0.88)',
    accentTop: '#BDBDBD',
    accentBottom: '#E0E0E0',
  },
}

const FALLBACK_GRADIENT: GenreGradient = {
  colorTop: '#060C14',
  colorBottom: '#1B3A6B',
  onTop: 'rgba(255,255,255,0.95)',
  onBottom: 'rgba(200,220,255,0.92)',
  accentTop: '#82B1FF',
  accentBottom: '#BBDEFB',
}

function resolveGradient(genre: string | null | undefined): GenreGradient {
  if (!genre) return FALLBACK_GRADIENT
  const g = GENRE_GRADIENTS[genre.trim()]
  if (g) return g
  const lower = genre.trim().toLowerCase()
  const found = Object.entries(GENRE_GRADIENTS).find(([k]) => k.toLowerCase() === lower)
  return found ? found[1] : FALLBACK_GRADIENT
}

// ── Time-of-day ikon seçimi ──────────────────────────────────────────────────
type TimeTag = 'Gece Dinleyicisi' | 'Sabah Dinleyicisi' | 'Akşam Dinleyicisi' | 'Gün Boyu Dinleyici'

function TimeIcon({ tag, color }: { tag: string; color: string }) {
  const size = 15
  const props = { size, color, strokeWidth: 1.5, 'aria-hidden': true as const }
  if (tag === 'Gece Dinleyicisi') return <Moon {...props} />
  if (tag === 'Sabah Dinleyicisi') return <Sunrise {...props} />
  if (tag === 'Akşam Dinleyicisi') return <Sun {...props} />
  return <Clock {...props} />
}

// ── Props ────────────────────────────────────────────────────────────────────
interface ProfileHeaderProps {
  displayName: string
  handle: string
  memberSince: string | null
  archetype: string
  dominantGenre?: string | null
  timeTag?: TimeTag
  peakHour?: number | null
  stats: {
    minutesThisMonth: number
    vaultTracks: number
    afterMidnightPct: number
  }
  followers?: number
  following?: number
  avatarUrl?: string | null
}

export function ProfileHeader({
  displayName,
  handle,
  archetype,
  dominantGenre,
  timeTag = 'Gün Boyu Dinleyici',
  stats,
  followers = 0,
  following = 0,
  avatarUrl,
}: ProfileHeaderProps) {
  const [copied, setCopied] = useState(false)
  const grad = resolveGradient(dominantGenre)

  async function handleShare() {
    const url = typeof window !== 'undefined' ? `${window.location.origin}/profile` : '/profile'
    if (typeof navigator !== 'undefined' && navigator.share) {
      try { await navigator.share({ title: `Rosso — ${handle}`, url }); return } catch { /* cancelled */ }
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* silent */ }
  }

  const minutesFmt = stats.minutesThisMonth.toLocaleString('tr-TR')

  return (
    <section
      className={styles.hero}
      style={{
        '--grad-top': grad.colorTop,
        '--grad-bottom': grad.colorBottom,
        '--on-top': grad.onTop,
        '--on-bottom': grad.onBottom,
        '--accent-top': grad.accentTop,
        '--accent-bottom': grad.accentBottom,
      } as React.CSSProperties}
    >
      {/* Noise texture overlay — sadece bu kart, fixed değil */}
      <div className={styles.noise} aria-hidden />

      {/* ── Mobil Ayarlar ikonu (sadece mobilde görünür) ── */}
      <Link
        href="/settings"
        className={styles.settingsBtn}
        aria-label="Ayarlar sayfasına git"
      >
        <Settings size={16} strokeWidth={1.75} aria-hidden />
      </Link>

      {/* ── Üst alan: avatar + isim + tag'ler ── */}
      <div className={styles.top}>
        {/* Profil fotoğrafı */}
        <div className={styles.avatarShell}>
          <div className={styles.avatarCore}>
            {avatarUrl ? (
              <img src={avatarUrl} alt={`${displayName} profil fotoğrafı`} className={styles.avatarImg} />
            ) : (
              <span className={styles.avatarInitial} aria-hidden>
                {displayName.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
        </div>

        {/* İsim + handle */}
        <div className={styles.identity}>
          <h1 className={styles.displayName}>{displayName}</h1>
          <p className={styles.handle}>{handle}</p>
        </div>
      </div>

      {/* ── Orta: archetype + time tag ── */}
      <div className={styles.tags}>
        {/* Archetype — kişilik kimliği, en belirgin */}
        <span className={styles.tagArchetype}>{archetype}</span>

        {/* Dinleme zamanı — ikon bazlı */}
        <span className={styles.tagTime} title={timeTag}>
          <TimeIcon tag={timeTag} color={grad.accentBottom} />
          <span className={styles.tagTimeLabel}>{timeTag}</span>
        </span>
      </div>

      {/* ── Alt alan: stat + takipçi + butonlar ── */}
      <div className={styles.bottom}>
        {/* Monthly Listening */}
        <div className={styles.statBlock}>
          <span className={styles.statValue}>{minutesFmt}</span>
          <span className={styles.statLabel}>dk / bu ay</span>
        </div>

        {/* Takipçi / Takip */}
        <div className={styles.socialBlock}>
          <div className={styles.socialPill}>
            <span className={styles.socialValue}>{followers.toLocaleString('tr-TR')}</span>
            <span className={styles.socialLabel}>Takipçi</span>
          </div>
          <div className={styles.socialDivider} aria-hidden />
          <div className={styles.socialPill}>
            <span className={styles.socialValue}>{following.toLocaleString('tr-TR')}</span>
            <span className={styles.socialLabel}>Takip</span>
          </div>
        </div>

        {/* Aksiyon butonları */}
        <div className={styles.actions}>
          <button type="button" disabled className={styles.btnFollow} title="Yakında">
            <UserPlus size={13} strokeWidth={1.75} aria-hidden />
            Takip Et
          </button>
          <button type="button" disabled className={styles.btnMessage} title="Yakında">
            <MessageSquare size={13} strokeWidth={1.75} aria-hidden />
            Mesaj
          </button>
          <button type="button" onClick={handleShare} className={styles.btnShare} aria-label="Profili paylaş">
            {copied
              ? <Check size={13} strokeWidth={1.75} aria-hidden />
              : <Share2 size={13} strokeWidth={1.75} aria-hidden />}
            {copied ? 'Kopyalandı' : 'Paylaş'}
          </button>
        </div>
      </div>
    </section>
  )
}
