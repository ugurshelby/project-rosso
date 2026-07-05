import { Disc3 } from 'lucide-react'
import { CoverArt } from '@/components/media/cover-art'
import styles from './playlist-detail.module.css'

interface TrackThumbProps {
  /** Rosso track id — görsel runtime proxy'den lazy çekilir (ToS-uyumlu). */
  trackId: string
}

export function TrackThumb({ trackId }: TrackThumbProps) {
  return (
    <CoverArt
      kind="track"
      id={trackId}
      size={40}
      alt=""
      fallback={<Disc3 size={18} strokeWidth={1.5} />}
    />
  )
}
