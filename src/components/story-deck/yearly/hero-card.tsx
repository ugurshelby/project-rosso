import Image from 'next/image'
import { VIBE_CARDS, type VibeCardId } from '@/lib/vibe-cards/data'
import styles from '../story-deck.module.css'

interface HeroCardProps {
  periodLabel: string
  fusionTitle: string
  frameSentence: string
  identityWords: string[]
  vibeCardId: VibeCardId
  index: number
  total: number
}

/**
 * Yıllık Recap Kart 1 — Hero/Unvan (spec §B.1). Aylık Kapak kartıyla aynı
 * motoru kullanır (build_recap, arketip başlığı) ama arka plan artık
 * dönem-bazlı VİBE KARTI görseli — spec §D: "10 vibe kartı yalnızca burada,
 * başka hiçbir kartta tekrarlanmaz."
 */
export function HeroCard({
  periodLabel,
  fusionTitle,
  frameSentence,
  identityWords,
  vibeCardId,
  index,
  total,
}: HeroCardProps) {
  const vibeCard = VIBE_CARDS[vibeCardId]
  return (
    <div className={styles.cardShell}>
      <div className={styles.geoField} aria-hidden="true">
        <Image
          src={`/vibe-cards/${vibeCardId}.webp`}
          alt={`${vibeCard.nameTr} vibe kartı`}
          fill
          style={{ objectFit: 'cover' }}
          sizes="(min-width: 1100px) 860px, (min-width: 768px) 640px, 100vw"
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(180deg, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0.8) 100%)',
          }}
        />
      </div>
      <div className={styles.cardContent}>
        <div className={`${styles.coverGrid} ${styles.heroCentered}`}>
          <span className={styles.tag}>YILLIK RECAP · {periodLabel.toUpperCase()}</span>

          <h2 className={`${styles.coverTitle} ${styles.heroTitleCentered}`}>{fusionTitle}</h2>
          <div className={styles.coverRule} />
          <p className={`${styles.coverFrame} ${styles.heroFrameCentered}`}>{frameSentence}</p>

          {identityWords.length > 0 && (
            <div className={`${styles.identityRow} ${styles.heroIdentityCentered}`}>
              {identityWords.map((word) => (
                <span className={styles.identityChip} key={word}>
                  {word}
                </span>
              ))}
            </div>
          )}

          <div className={styles.cardFooter} style={{ width: '100%' }}>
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
