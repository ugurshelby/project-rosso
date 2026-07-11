import { VibeCardArt } from '@/components/vibe-cards/vibe-card-art'
import { VIBE_CARDS, pickVibeCardId, type VibeCardId } from '@/lib/vibe-cards/data'
import { GenreGeometryField } from '../genre-geometry-field'
import styles from '../story-deck.module.css'

interface ClosingCardProps {
  periodLabel: string
  fusionTitle: string
  totalMinutes: number
  artistCount: number
  dominantGenre: string | null
  seed: string
  /** Sinyal-eşleştirmeli kart (matchVibeCard). Verilmezse seed hash'ine düşer. */
  vibeCardId?: VibeCardId
  index: number
  total: number
}

/**
 * Kart 06 — Kapanış + Vibe Kartı. rosso-recap-module.md §2.1 madde 6.
 * `seed` şu an dönem+kullanıcı bazlı deterministik hash (pickVibeCardId) —
 * gerçek eşleştirme kural tablosu backend'e bağlanınca değişecek.
 */
export function ClosingCard({
  periodLabel,
  fusionTitle,
  totalMinutes,
  artistCount,
  dominantGenre,
  seed,
  vibeCardId: matched,
  index,
  total,
}: ClosingCardProps) {
  const vibeCardId = matched ?? pickVibeCardId(seed)
  const vibeCard = VIBE_CARDS[vibeCardId]

  return (
    <div className={styles.cardShell}>
      <GenreGeometryField genre={dominantGenre} />
      <div className={styles.cardContent}>
        <span className={styles.cardEyebrow}>RECAP · {periodLabel.toUpperCase()}</span>
        <div className={styles.closingBadgeWrap}>
          <div className={styles.closingBadgeArt}>
            <VibeCardArt id={vibeCardId} />
          </div>
          <div className={styles.closingBadgeTitle}>{vibeCard.nameTr}</div>
          <div className={styles.closingBadgeSub}>{periodLabel}&apos;in Vibe Kartı</div>
        </div>
        <p className={styles.cardFrame} style={{ textAlign: 'center', maxWidth: 'none' }}>
          {totalMinutes.toLocaleString('tr-TR')} dakika, {artistCount.toLocaleString('tr-TR')} sanatçı, tek bir kimlik: {fusionTitle}.
        </p>
        <div className={styles.cardFooter}>
          <span className={styles.rossoMark}>ROSSO</span>
          <span className={`${styles.srcBadge} ${styles.srcBadgeLight}`}>
            {String(index + 1).padStart(2, '0')}/{String(total).padStart(2, '0')} · PAYLAŞ →
          </span>
        </div>
      </div>
    </div>
  )
}
