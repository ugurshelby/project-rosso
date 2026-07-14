import Link from 'next/link'
import { Users } from 'lucide-react'
import { VibeCardArt } from '@/components/vibe-cards/vibe-card-art'
import { VIBE_CARDS, pickVibeCardId, type VibeCardId } from '@/lib/vibe-cards/data'
import { GenreGeometryField } from '../genre-geometry-field'
import styles from '../story-deck.module.css'

interface ClosingCardProps {
  periodLabel: string
  fusionTitle: string
  dominantGenre: string | null
  seed: string
  /** Sinyal-eşleştirmeli kart (matchVibeCard). Verilmezse seed hash'ine düşer. */
  vibeCardId?: VibeCardId
  index: number
  total: number
}

/**
 * Kart 05 — Kapanış + Vibe Kartı. Editorial düzen (recap-redesign-spec,
 * 2026-07-14 revizyonu: sayı şeridi kaldırıldı — plan §0 Karar #3, aynı
 * sayılar zaten Hacim kartında gösteriliyordu, tekrar hissi yaratıyordu.
 * Bu kart artık tek cümle + vibe görseli + sosyal köprü CTA'sı, "veri" değil).
 *
 * NOT: Vibe görselini arka plana "bulanık yaymak" için SVG'yi İKİNCİ KEZ
 * basmıyoruz — VibeCardArt'ın <defs> id'leri sabit (v1bg, v4glow…), ikinci
 * kopya yinelenen HTML id üretir (geçersiz DOM, tanımsız davranış). Bunun
 * yerine kartın kendi gölgesi + geometri alanı derinliği veriyor.
 */
export function ClosingCard({
  periodLabel,
  fusionTitle,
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
      <GenreGeometryField genre={dominantGenre} variant="closing" muted />
      <div className={styles.cardContent}>
        <div className={styles.closingGrid}>
          <span className={styles.tag} style={{ alignSelf: 'center' }}>
            {periodLabel.toUpperCase()}&apos;İN VİBE KARTI
          </span>

          <div className={styles.closingArt}>
            <VibeCardArt id={vibeCardId} />
          </div>

          <h2 className={styles.closingTitle}>{vibeCard.nameTr}</h2>
          <div className={styles.closingSub}>{fusionTitle}</div>

          <Link href="/discover" className={styles.closingDiscoverCta}>
            <Users size={14} strokeWidth={1.75} aria-hidden />
            Bu vibe&apos;ı paylaşanları keşfet
          </Link>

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
