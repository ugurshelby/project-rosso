import { Skeleton } from '@/components/ui/skeleton'
import styles from '@/app/(dashboard)/playlists/create/automations.module.css'

/** Otomasyon yönetimi iskeleti — mevcut automations CSS modülünü paylaşır (kural-performans §4.2). */
export default function AutomationsLoading() {
  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <Skeleton height="0.875rem" width="84px" radius="4px" />
        <Skeleton height="2rem" width="min(100%, 280px)" radius="8px" />
        <Skeleton height="0.9375rem" width="min(100%, 420px)" radius="4px" />
      </div>

      <div className={styles.section}>
        <Skeleton height="0.8rem" width="140px" radius="4px" />
        <Skeleton height="128px" width="100%" radius="16px" />
        <Skeleton height="128px" width="100%" radius="16px" />
      </div>
    </div>
  )
}
