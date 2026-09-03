'use client'

import { Share2, UserPlus, MessageSquare, Check, Moon, Sun, Sunrise, Clock, Settings } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { UserAvatar } from '@/components/user-avatar'
import { resolveGenreGradient as resolveGradient } from '@/lib/genre/genre-palettes'
import styles from './ProfileHeader.module.css'

// ── Time-of-day ikon seçimi ──────────────────────────────────────────────────
type TimeTag = 'Night listener' | 'Morning listener' | 'Evening listener' | 'All-day listener'

function TimeIcon({ tag, color }: { tag: string; color: string }) {
  const size = 15
  const props = { size, color, strokeWidth: 1.5, 'aria-hidden': true as const }
  if (tag === 'Night listener') return <Moon {...props} />
  if (tag === 'Morning listener') return <Sunrise {...props} />
  if (tag === 'Evening listener') return <Sun {...props} />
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
  timeTag = 'All-day listener',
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

  const minutesFmt = stats.minutesThisMonth.toLocaleString('en-US')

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
        aria-label="Go to Settings"
      >
        <Settings size={16} strokeWidth={1.75} aria-hidden />
      </Link>

      {/* ── Üst alan: avatar + isim + tag'ler ── */}
      <div className={styles.top}>
        {/* Profil fotoğrafı */}
        <div className={styles.avatarShell}>
          <div className={styles.avatarCore}>
            <UserAvatar
              src={avatarUrl}
              name={displayName}
              className={styles.avatarInitial}
              imgClassName={styles.avatarImg}
            />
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
            <span className={styles.socialValue}>{followers.toLocaleString('en-US')}</span>
            <span className={styles.socialLabel}>Followers</span>
          </div>
          <div className={styles.socialDivider} aria-hidden />
          <div className={styles.socialPill}>
            <span className={styles.socialValue}>{following.toLocaleString('en-US')}</span>
            <span className={styles.socialLabel}>Takip</span>
          </div>
        </div>

        {/* Aksiyon butonları */}
        <div className={styles.actions}>
          <button type="button" disabled className={styles.btnFollow} title="Coming soon">
            <UserPlus size={13} strokeWidth={1.75} aria-hidden />
            Follow
          </button>
          <button type="button" disabled className={styles.btnMessage} title="Coming soon">
            <MessageSquare size={13} strokeWidth={1.75} aria-hidden />
            Message
          </button>
          <button type="button" onClick={handleShare} className={styles.btnShare} aria-label="Share profile">
            {copied
              ? <Check size={13} strokeWidth={1.75} aria-hidden />
              : <Share2 size={13} strokeWidth={1.75} aria-hidden />}
            {copied ? 'Copied' : 'Share'}
          </button>
        </div>
      </div>
    </section>
  )
}
