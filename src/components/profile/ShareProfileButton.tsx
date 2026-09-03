/*
 * ⚠ ÖLÜ KOD (ölçüldü 2026-08-22, refine turu 4) — hiçbir yerden import
 * edilmiyor. Efendim'in kararı (2026-08-14): paylaşım özelliği kaldırıldı.
 *
 * SİLİNMEDİ: dosya silme ayrı onay ister (project rules §6). Efendim
 * onaylarsa bu dosya kaldırılabilir.
 */
'use client'

import { useState } from 'react'
import { Share2, Check } from 'lucide-react'

interface ShareProfileButtonProps {
  handle: string
}

export function ShareProfileButton({ handle }: ShareProfileButtonProps) {
  const [copied, setCopied] = useState(false)

  async function handleShare() {
    const url =
      typeof window !== 'undefined' ? `${window.location.origin}/profile` : '/profile'
    const shareData = { title: `Rosso — ${handle}`, text: 'My musical identity', url }

    // Web Share API varsa onu kullan; yoksa panoya kopyala.
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share(shareData)
        return
      } catch {
        // Kullanıcı iptal etti veya desteklenmiyor → kopyalamaya düş.
      }
    }

    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Pano erişimi yoksa sessizce geç.
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      className="inline-flex items-center gap-1.5 text-sm font-medium text-(--color-text-primary) border border-(--color-border) rounded-(--radius-md) px-3 py-1.5 hover:border-(--color-accent) transition-colors"
    >
      {copied ? (
        <>
          <Check size={15} aria-hidden />
          Link copied
        </>
      ) : (
        <>
          <Share2 size={15} aria-hidden />
          Share profile
        </>
      )}
    </button>
  )
}
