import { Skeleton } from '@/components/ui/skeleton'
import styles from './profile-skeleton.module.css'

/**
 * Birleşik profil yükleme iskeleti (B · Sosyal Sütun düzeni).
 * /profile ve /u/[username] aynı bileşeni kullandığı için iskelet de ortak:
 * desktop'ta sol kimlik sütunu + sağ kart ızgarası, mobilde dikey akış.
 */
export function ProfileSkeleton() {
  return (
    <div className={styles.page}>
      {/* Sol: kimlik sütunu */}
      <div className={styles.hero}>
        <Skeleton width="100%" height="320px" radius="20px" />
        <Skeleton height="1.5rem" width="60%" radius="6px" style={{ marginTop: '1rem' }} />
        <Skeleton height="0.8rem" width="35%" radius="4px" style={{ marginTop: '0.4rem' }} />
        <div className={styles.chips}>
          {[3, 4, 5].map((w, i) => (
            <Skeleton key={i} height="1.5rem" width={`${w}rem`} radius="999px" />
          ))}
        </div>
        <Skeleton height="44px" width="100%" radius="10px" style={{ marginTop: '0.75rem' }} />
      </div>

      {/* Sağ: içerik kartları */}
      <div className={styles.grid}>
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className={styles.card}>
            <Skeleton height="0.7rem" width="45%" radius="4px" />
            <div className={styles.rows}>
              {Array.from({ length: 3 }).map((__, j) => (
                <div key={j} className={styles.row}>
                  <Skeleton height="36px" width="36px" radius="8px" />
                  <Skeleton height="0.8rem" width={`${50 + j * 10}%`} radius="4px" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
