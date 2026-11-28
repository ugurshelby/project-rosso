import { Disc3 } from 'lucide-react'
import { CoverArt } from '@/components/media/cover-art'

interface TrackThumbProps {
  /** Rosso track id — görsel runtime proxy'den lazy çekilir (ToS-uyumlu). */
  trackId: string
  /** Sunucudan hazır gelen kapak URL'si — doluysa ek /api/images isteği atılmaz. */
  src?: string | null
  /** Kapak yoksa deterministik gradyan üretilir (dashboard-design.md §3.7). */
  title?: string
  artist?: string
}

export function TrackThumb({ trackId, src, title, artist }: TrackThumbProps) {
  return (
    <CoverArt
      kind="track"
      id={trackId}
      src={src ?? null}
      // 96 = 48px kapağın 2x'i (retina). Tam boyut istemek bulanıklığı önler.
      size={96}
      alt=""
      fallbackTitle={title}
      fallbackSubtitle={artist}
      fallback={<Disc3 size={20} strokeWidth={1.5} />}
    />
  )
}
