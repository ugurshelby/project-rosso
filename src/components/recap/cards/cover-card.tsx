import { recapCoverArtSrc, type RecapCoverArtId } from '@/lib/recap/cover-art'
import styles from './cover-card.module.css'

/**
 * Kart 1 — Kitap Kapağı (FAZ R0, 2026-07-20).
 *
 * "Bu kart bir veri kartı değil, bir kapı." Devasa başlık + sanat eseri arka
 * plan + tek satır etiket. Algoritmik yorum YOK — yalnız dönem ve marka.
 *
 * `title` yıllıkta "2025", aylıkta "Mayıs 2026" olur; ölçek `clamp()` ile
 * uzunluğa dayanıklıdır (uzun ay adları taşmaz, bkz. CSS).
 */
export function CoverCard({
  title,
  coverArtId,
  issueLabel,
}: {
  title: string
  coverArtId: RecapCoverArtId
  /** Örn. "ANNUAL ARCHIVE" | "MONTHLY ISSUE" — donmuş payload'dan gelir. */
  issueLabel: string
}) {
  return (
    <div className={styles.frame}>
      <div className={styles.art}>
        {/* eslint-disable-next-line @next/next/no-img-element -- journey-view.tsx ile aynı desen */}
        <img src={recapCoverArtSrc(coverArtId)} alt="" />
      </div>
      <div className={styles.scrim} />
      <div className={styles.content}>
        <p className={styles.eyebrow}>{issueLabel}</p>
        <h1 className={styles.title}>{title}</h1>
      </div>
    </div>
  )
}
