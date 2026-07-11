import { GenreGeometryField } from '../genre-geometry-field'
import styles from '../story-deck.module.css'

interface CoverCardProps {
  periodLabel: string
  fusionTitle: string
  frameSentence: string
  dominantGenre: string | null
  /** persona.identity_words — şimdiye kadar üretiliyor ama HİÇ gösterilmiyordu. */
  identityWords?: string[]
  index: number
  total: number
}

/**
 * Kart 01 — Kapak. Editorial/dergi kapağı düzeni (recap-redesign-spec).
 * Başlık üst yarıya dayanır, kimlik kelimeleri alta oturur. Eski sürümde
 * her şey alt köşeye sıkışıyordu ve identity_words hiç görünmüyordu.
 */
export function CoverCard({
  periodLabel,
  fusionTitle,
  frameSentence,
  dominantGenre,
  identityWords = [],
  index,
  total,
}: CoverCardProps) {
  return (
    <div className={styles.cardShell}>
      <GenreGeometryField genre={dominantGenre} variant="cover" />
      <div className={styles.cardContent}>
        <div className={styles.coverGrid}>
          <span className={styles.tag}>RECAP · {periodLabel.toUpperCase()}</span>

          <h2 className={styles.coverTitle}>{fusionTitle}</h2>
          <div className={styles.coverRule} />
          <p className={styles.coverFrame}>{frameSentence}</p>

          {identityWords.length > 0 && (
            <div className={styles.identityRow}>
              {identityWords.map((word) => (
                <span className={styles.identityChip} key={word}>
                  {word}
                </span>
              ))}
            </div>
          )}

          <div className={styles.cardFooter}>
            <span className={styles.rossoMark}>ROSSO</span>
            <span className={styles.srcBadge}>
              {String(index + 1).padStart(2, '0')}/{String(total).padStart(2, '0')}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
