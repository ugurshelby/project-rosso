import { recapCoverArtSrc, type RecapCoverArtId } from '@/lib/recap/cover-art'
import styles from './cover-card.module.css'

/**
 * Kart 1 — Kitap Kapağı (Yıllık Recap, FAZ R0, 2026-07-20).
 *
 * "Bu kart bir veri kartı değil, bir kapı." Devasa yıl rakamı + sanat eseri
 * arka plan + tek satır etiket. Algoritmik yorum YOK — yalnız yıl ve marka.
 */
export function CoverCard({
  year,
  coverArtId,
  issueLabel,
}: {
  year: number
  coverArtId: RecapCoverArtId
  /** Örn. "ROSSO // VOLUME 05" veya "ANNUAL ARCHIVE" — çağıran belirler. */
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
        <h1 className={styles.year}>{year}</h1>
      </div>
    </div>
  )
}
