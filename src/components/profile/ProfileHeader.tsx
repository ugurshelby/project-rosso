'use client'

import { Share2, UserPlus, MessageSquare, Check } from 'lucide-react'
import { useState } from 'react'
import { LivingAvatar } from './LivingAvatar'
import styles from './ProfileHeader.module.css'

interface ProfileHeaderProps {
  displayName: string
  handle: string
  memberSince: string | null
  archetype: string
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
      try { await navigator.share({ title: `Rosso — ${handle}`, url }); return } catch { /* cancelled */ }
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* silent */ }
  }

  return (
    <section className={styles.header}>
      {/* ── Sol: tüm metin içeriği ── */}
      <div className={styles.content}>
        {/* Eyebrow */}
        <p className={styles.eyebrow}>
          <span className={styles.eyebrowDot} />
          {handle}{memberSince ? ` · ${memberSince}'den beri` : ''}
        </p>

        {/* İsim */}
        <h1 className={styles.displayName}>{displayName}</h1>

        {/* Badge'ler */}
        <div className={styles.badges}>
          <span className={`${styles.badge} ${styles.badgeGenre}`}>{archetype}</span>
          {dominantGenre && (
            <span className={`${styles.badge} ${styles.badgeSecondary}`}>{dominantGenre}</span>
          )}
          <span className={styles.badge}>{timeTag}</span>
          {matchPct != null && (
            <span className={`${styles.badge} ${styles.badgeAccent}`}>+{matchPct}% Uyum</span>
          )}
        </div>

        {/* Stat strip */}
        <div className={styles.statStrip}>
          <StatPill label="Bu ay (dk)" value={stats.minutesThisMonth.toLocaleString('tr-TR')} />
          <span className={styles.statDivider} />
          <StatPill label="Vault şarkı" value={stats.vaultTracks.toLocaleString('tr-TR')} />
          <span className={styles.statDivider} />
          <StatPill label="Gece yarısı" value={`%${stats.afterMidnightPct}`} />
        </div>

        {/* Aksiyon butonları */}
        <div className={styles.actions}>
          <button type="button" disabled className={styles.btnFollow} title="Sosyal özellikler yakında">
            <UserPlus size={14} aria-hidden />
            Takip Et
          </button>
          <button type="button" disabled className={styles.btnMessage} title="Mesajlaşma yakında">
            <MessageSquare size={14} aria-hidden />
            Mesaj
          </button>
          <button type="button" onClick={handleShare} className={styles.btnShare} aria-label="Profili paylaş">
            {copied ? <Check size={14} aria-hidden /> : <Share2 size={14} aria-hidden />}
            {copied ? 'Kopyalandı' : 'Paylaş'}
          </button>
          <p className={styles.comingSoon}>Sosyal özellikler · Yakında</p>
        </div>
      </div>

      {/* ── Sağ: Dekoratif sphere ── */}
      <div className={styles.sphereWrap} aria-hidden>
        <LivingAvatar genre={dominantGenre} liveliness={1.4} hero />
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
