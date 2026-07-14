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
  /** İstatistik şeridi — 2026-07-14 Efendim: "geri gelsin" (bir önceki
   * revizyonda kaldırılmıştı, Hacim kartıyla tekrar sayıldığı için). */
  totalMinutes: number
  trackCount: number
  artistCount: number
  index: number
  total: number
}

const nf = new Intl.NumberFormat('tr-TR')

/**
 * Kart 05 — Kapanış + Vibe Kartı. Editorial düzen. 2026-07-14 son revizyon:
 * istatistik şeridi geri geldi (Efendim: önceki kaldırma kararı yanlıştı,
 * bu kart Hacim'den AYRI bir özet olarak da anlamlıydı) + CTA butonu aşağı
 * alınıp glassmorphism ile canlı bir vurguya kavuştu.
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
  totalMinutes,
  trackCount,
  artistCount,
  index,
  total,
}: ClosingCardProps) {
  const vibeCardId = matched ?? pickVibeCardId(seed)
  const vibeCard = VIBE_CARDS[vibeCardId]
  const hours = Math.round(totalMinutes / 60)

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

          <dl className={styles.closingStats}>
            <div>
              <dt>Saat</dt>
              <dd>{nf.format(hours)}</dd>
            </div>
            <div>
              <dt>Şarkı</dt>
              <dd>{nf.format(trackCount)}</dd>
            </div>
            <div>
              <dt>Sanatçı</dt>
              <dd>{nf.format(artistCount)}</dd>
            </div>
          </dl>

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
