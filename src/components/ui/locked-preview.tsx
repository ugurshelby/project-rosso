'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Lock } from 'lucide-react'
import styles from './locked-preview.module.css'

interface LockedPreviewProps {
  /** Kartın gerçek tasarımını temsil eden içerik — veri olmadığı için placeholder
   *  değerlerle (ör. "24", "Pop") doldurulur, arka planda blurlu duracak. */
  children: React.ReactNode
  /** Kilit açılınca gösterilecek kısa mesaj — "veri yükleyince burada ne olacak". */
  label: string
  href?: string
}

/**
 * Veri henüz olmayan kullanıcılar için kilitli/blur önizleme (Efendim
 * 2026-07-17, madde 9): "UI'da kartlar gizlenmesin, gerçek tasarım blur
 * arkasında dursun, kilit ikonuna tıklayınca güzel bir animasyonla açılsın."
 *
 * v1 (§1.7 — basit çalışan hâl önce): tek bileşen, tıklanınca kilit + blur
 * kalkıp `label` mesajını gösterir. Gelecek katmanlar (otomatik açılma veri
 * gelince, pro-plan kilidi) bunun üstüne eklenecek — bu bileşeni kırmadan.
 */
export function LockedPreview({ children, label, href = '/data' }: LockedPreviewProps) {
  const [unlocked, setUnlocked] = useState(false)

  if (unlocked) {
    return (
      <div className={styles.revealed}>
        <p className={styles.revealedMsg}>{label}</p>
        <Link href={href} className={styles.revealedCta}>
          Upload your history
        </Link>
      </div>
    )
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.blurred} aria-hidden>{children}</div>
      <button
        type="button"
        className={styles.lockButton}
        onClick={() => setUnlocked(true)}
        aria-label={`Kilidi aç: ${label}`}
      >
        <span className={styles.lockIcon}>
          <Lock size={18} strokeWidth={1.75} aria-hidden />
        </span>
        <span className={styles.lockLabel}>Unlock</span>
      </button>
    </div>
  )
}
