'use client'

import { Share2, UserPlus, MessageSquare } from 'lucide-react'
import { useState } from 'react'
import { Check } from 'lucide-react'
import { LivingAvatar } from './LivingAvatar'
import styles from './ProfileHeader.module.css'

interface ProfileHeaderProps {
  displayName: string
  handle: string
  memberSince: string | null
  archetype: string
  /** Dominant genre — sphere palette seçimi için */
  dominantGenre?: string | null
  timeTag?: string
  matchPct?: number
  stats: {
    minutesThisMonth: number
    vaultTracks: number
    afterMidnightPct: number
  }
}

export function ProfileHeader({
  displayName,
  handle,
  memberSince,
  archetype,
  dominantGenre,
  timeTag = 'Gece Dinleyicisi',
  matchPct,
  stats,
}: ProfileHeaderProps) {
  const [copied, setCopied] = useState(false)

  async function handleShare() {
    const url = typeof window !== 'undefined' ? `${window.location.origin}/profile` : '/profile'
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: `Rosso — ${handle}`, url })
        return
      } catch { /* user cancelled */ }
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* silent */ }
  }

  return (
    <section className={styles.header}>
      {/* Sphere avatar */}
      <div className={styles.sphereWrap}>
        <LivingAvatar genre={dominantGenre} liveliness={1.2} />
      </div>

      {/* Meta */}
      <div className={styles.meta}>
        {/* Top row: name + share */}
        <div className={styles.nameRow}>
          <div className={styles.nameBlock}>
            <h1 className={styles.displayName}>{displayName}</h1>
            <p className={styles.handle}>{handle}{memberSince ? ` · ${memberSince}'den beri` : ''}</p>
          </div>
          <button
            type="button"
            onClick={handleShare}
            className={styles.shareBtn}
            aria-label="Profili paylaş"
          >
            {copied ? <Check size={15} aria-hidden /> : <Share2 size={15} aria-hidden />}
            {copied ? 'Kopyalandı' : 'Paylaş'}
          </button>
        </div>

        {/* Badges — hiyerarşi: genre > time */}
        <div className={styles.badges}>
          <span className={`${styles.badge} ${styles.badgeGenre}`}>{archetype}</span>
          <span className={styles.badge}>{timeTag}</span>
          {matchPct != null && (
            <span className={`${styles.badge} ${styles.badgeAccent}`}>
              +{matchPct}% Uyum Modu
            </span>
          )}
        </div>

        {/* Stat strip */}
        <div className={styles.statStrip}>
          <StatPill label="Bu ay (dk)" value={stats.minutesThisMonth.toLocaleString('tr-TR')} />
          <div className={styles.statDivider} />
          <StatPill label="Vault şarkı" value={stats.vaultTracks.toLocaleString('tr-TR')} />
          <div className={styles.statDivider} />
          <StatPill label="Gece yarısı" value={`%${stats.afterMidnightPct}`} />
        </div>

        {/* Action buttons */}
        <div className={styles.actions}>
          <button
            type="button"
            disabled
            className={styles.btnFollow}
            title="Sosyal özellikler yakında"
          >
            <UserPlus size={15} aria-hidden />
            Takip Et
          </button>
          <button
            type="button"
            disabled
            className={styles.btnMessage}
            title="Mesajlaşma yakında"
          >
            <MessageSquare size={15} aria-hidden />
            Mesaj
          </button>
          <p className={styles.comingSoon}>Sosyal özellikler · Yakında</p>
        </div>
      </div>
    </section>
  )
}

function StatPill({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.statPill}>
      <span className={styles.statValue}>{value}</span>
      <span className={styles.statLabel}>{label}</span>
    </div>
  )
}
