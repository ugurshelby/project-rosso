import { Skeleton } from '@/components/ui/skeleton'
import styles from './profile-loading.module.css'

export default function ProfileLoading() {
  return (
    <div className={styles.page}>
      {/* Profile header */}
      <div className={styles.profileHeader}>
        <Skeleton width="72px" height="72px" radius="50%" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <Skeleton height="1.25rem" width="10rem" radius="6px" />
          <Skeleton height="0.75rem" width="7rem" radius="4px" />
        </div>
      </div>

      {/* Bento grid */}
      <div className={styles.bento}>
        {/* Büyük kart */}
        <div className={`${styles.card} ${styles.cardLarge}`}>
          <Skeleton height="0.85rem" width="7rem" radius="4px" />
          <div className={styles.trackList}>
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className={styles.trackRow}>
                <Skeleton width="32px" height="32px" radius="6px" style={{ flexShrink: 0 }} />
                <Skeleton height="0.8rem" width={`${65 - i * 7}%`} radius="4px" />
              </div>
            ))}
          </div>
        </div>

        {/* Küçük kartlar */}
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className={styles.card}>
            <Skeleton height="0.85rem" width="6rem" radius="4px" />
            <Skeleton height="2.5rem" width="60%" radius="4px" style={{ marginTop: '0.5rem' }} />
            <Skeleton height="0.7rem" width="45%" radius="4px" />
          </div>
        ))}
      </div>
    </div>
  )
}
