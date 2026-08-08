'use client'

import { useState } from 'react'
import { Share2, Check } from 'lucide-react'
import { useToast } from '@/components/ui/toast'
import styles from './share-button.module.css'

/**
 * Profil paylaş butonu — hem kendi profilinde hem başkasınınkinde çalışır.
 * Mobilde native paylaşım (Web Share API), masaüstünde panoya kopyalama fallback.
 */
export function ShareButton({
  username,
  displayName,
  variant = 'solid',
}: {
  username: string
  displayName?: string | null
  variant?: 'solid' | 'ghost'
}) {
  const { toast } = useToast()
  const [copied, setCopied] = useState(false)

  async function onShare() {
    const url = typeof window !== 'undefined'
      ? `${window.location.origin}/u/${username}`
      : `/u/${username}`
    const title = displayName ? `${displayName} — Rosso` : `@${username} — Rosso`

    // Native paylaşım (mobil) varsa onu kullan.
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title, url })
        return
      } catch {
        // kullanıcı iptal etti veya desteklenmiyor → panoya düş.
      }
    }
    // Panoya kopyala fallback.
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      toast('success', 'Profil bağlantısı kopyalandı.')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast('error', 'Bağlantı kopyalanamadı.')
    }
  }

  return (
    <button
      type="button"
      className={`${styles.share} ${variant === 'ghost' ? styles.ghost : styles.solid}`}
      onClick={onShare}
      aria-label="Profili paylaş"
    >
      {copied ? <Check size={16} strokeWidth={1.8} /> : <Share2 size={16} strokeWidth={1.5} />}
      <span>{copied ? 'Kopyalandı' : 'Paylaş'}</span>
    </button>
  )
}
