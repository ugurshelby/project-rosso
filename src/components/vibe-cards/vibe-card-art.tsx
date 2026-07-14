import Image from 'next/image'
import { VIBE_CARDS, type VibeCardId } from '@/lib/vibe-cards/data'

/**
 * Vibe Kartı görselleri — gerçek sanat eserleri (2026-07-14, Efendim temin etti).
 * Eski placeholder SVG'ler (figürsüz, kötü çizilmiş insansı şekiller) kaldırıldı.
 * Kaynak: `design-components/art-images/vibe-cards/` → `public/vibe-cards/*.webp`
 * (1500×1500, WebP q88, Canva metadata temizlendi). Dosya adı = VibeCardId.
 *
 * Bu bileşen hem story-deck kapanış kartında (büyük, `.closingArt` %66 genişlik)
 * hem Taste hero'sunda (küçük, 84×84 `.artWrap`) kullanılır — ikisi de `position:
 * relative` + `overflow:hidden` kap veriyor, `fill` modu bu yüzden uygun.
 */

interface VibeCardArtProps {
  id: VibeCardId
  className?: string
}

export function VibeCardArt({ id, className }: VibeCardArtProps) {
  const card = VIBE_CARDS[id]
  return (
    <Image
      src={`/vibe-cards/${id}.webp`}
      alt={`${card.nameTr} vibe kartı sanat eseri`}
      fill
      className={className}
      style={{ objectFit: 'cover' }}
      sizes="(min-width: 768px) 480px, 100vw"
    />
  )
}
