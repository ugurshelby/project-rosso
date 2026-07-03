import { Disc3 } from 'lucide-react'
import styles from './playlist-detail.module.css'

interface TrackThumbProps {
  albumImageUrl: string | null | undefined
}

export function TrackThumb({ albumImageUrl }: TrackThumbProps) {
  if (albumImageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={albumImageUrl}
        alt=""
        className={styles.trackThumbImg}
        width={40}
        height={40}
        loading="lazy"
      />
    )
  }

  return (
    <div className={styles.trackThumbFallback} aria-hidden>
      <Disc3 size={18} strokeWidth={1.5} />
    </div>
  )
}
