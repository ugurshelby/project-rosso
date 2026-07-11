import { Skeleton } from '@/components/ui/skeleton'
import { SkeletonTrackRow } from '@/components/ui/SkeletonTrackRow'
import { Card } from '@/components/ui/card'
import styles from '@/components/playlists/playlist-detail.module.css'

export default function PlaylistDetailLoading() {
  return (
    <div className={styles.loadingPage}>
      <div className={styles.loadingHero}>
        <Skeleton className={styles.loadingHeroCover} />
        <div className={styles.loadingHeroBody}>
          <Skeleton height="2rem" width="min(100%, 260px)" radius="6px" />
          <Skeleton height="0.875rem" width="min(100%, 180px)" radius="4px" />
        </div>
      </div>

      <Card className={styles.loadingTrackCard}>
        <div className={styles.loadingTrackList}>
          {Array.from({ length: 8 }).map((_, i) => (
            <SkeletonTrackRow key={i} />
          ))}
        </div>
      </Card>
    </div>
  )
}
