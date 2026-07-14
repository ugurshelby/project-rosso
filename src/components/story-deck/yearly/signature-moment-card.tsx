import type { SignatureMoment } from '@/lib/recap/yearly-narratives'
import { StaticArtBackground } from './static-art-background'
import styles from '../story-deck.module.css'
import yearlyStyles from './yearly-cards.module.css'

interface SignatureMomentCardProps {
  periodLabel: string
  moment: SignatureMoment | null
  index: number
  total: number
}

/**
 * Yıllık Recap Kart 12 — Signature Moment (spec §B.12). Kullanıcı yalnızca
 * BİR rekor görür (öncelik sıralı ilk-eşik-geçen aday, bkz. pickSignatureMoment).
 */
export function SignatureMomentCard({ periodLabel, moment, index, total }: SignatureMomentCardProps) {
  return (
    <div className={styles.cardShell}>
      <StaticArtBackground file="floating-moss-flower-island" alt="Signature Moment" />
      <div className={styles.cardContent}>
        <div className={yearlyStyles.signatureGrid}>
          <span className={styles.tag}>{periodLabel.toUpperCase()} · İMZA ANIN</span>

          {moment ? (
            <>
              <p className={yearlyStyles.signatureHeadline}>{moment.headline}</p>
              <p className={yearlyStyles.signatureDetail}>{moment.detail}</p>
            </>
          ) : (
            <p className={yearlyStyles.peakSub}>Bu yıl için öne çıkan bir an bulunamadı.</p>
          )}

          <div className={styles.cardFooter}>
            <span className={styles.rossoMark}>ROSSO</span>
            <span className={`${styles.srcBadge} ${styles.srcBadgeLight}`}>
              {String(index + 1).padStart(2, '0')}/{String(total).padStart(2, '0')}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
