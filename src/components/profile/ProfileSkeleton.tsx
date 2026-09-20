import styles from './ProfileSkeleton.module.css'

/**
 * Dark purple card themed skeleton loader for public/private profile view.
 */
export function ProfileSkeleton() {
  return (
    <div className={styles.container} aria-busy="true" aria-label="Loading profile">
      <div className={styles.heroSkeleton}>
        <div className={styles.gallerySkeleton} />
        <div className={styles.heroBodySkeleton}>
          <div className={styles.nameSkeleton} />
          <div className={styles.handleSkeleton} />
          <div className={styles.chipsSkeleton}>
            <div className={styles.chipSkeleton} />
            <div className={styles.chipSkeleton} />
            <div className={styles.chipSkeleton} />
          </div>
          <div className={styles.bioSkeleton} />
        </div>
      </div>

      <div className={styles.gridSkeleton}>
        <div className={styles.cardSkeleton}>
          <div className={styles.cardHeaderSkeleton} />
          <div className={styles.cardBodySkeleton} />
        </div>
        <div className={styles.cardSkeleton}>
          <div className={styles.cardHeaderSkeleton} />
          <div className={styles.cardBodySkeleton} />
        </div>
        <div className={styles.cardSkeleton}>
          <div className={styles.cardHeaderSkeleton} />
          <div className={styles.cardBodySkeleton} />
        </div>
        <div className={styles.cardSkeleton}>
          <div className={styles.cardHeaderSkeleton} />
          <div className={styles.cardBodySkeleton} />
        </div>
      </div>
    </div>
  )
}
