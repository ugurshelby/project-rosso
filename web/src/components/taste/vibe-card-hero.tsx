import { VibeCardArt } from '@/components/vibe-cards/vibe-card-art'
import { VIBE_CARDS, pickVibeCardId, type VibeCardId } from '@/lib/vibe-cards/data'
import { getVibeCardNarrative } from '@/lib/vibe-cards/narrative'
import type { Translator } from '@/lib/i18n/translate'
import styles from './vibe-card-hero.module.css'

interface VibeCardHeroProps {
  /** Deterministik fallback anahtarı (ör. user id) — `vibeCardId` verilmezse kullanılır. */
  seed: string
  /** Gerçek sinyal eşleştirmesiyle seçilmiş kart (matchVibeCard). Verilirse seed yerine bu. */
  vibeCardId?: VibeCardId
  t: Translator['t']
}

/**
 * Taste — 1:1 Vibe Kartı Hero sahnesi.
 * Progressive blur tek katman: backdrop-filter + saf siyah gradient + mask-image.
 * Kare oranı (1:1) hiçbir kırılma noktasında bozulmaz; görsel ön plandadır.
 */
export function VibeCardHero({ seed, vibeCardId: matched, t }: VibeCardHeroProps) {
  const vibeCardId = matched ?? pickVibeCardId(seed)
  const vibeCard = VIBE_CARDS[vibeCardId]
  const narrative = getVibeCardNarrative(vibeCardId)

  return (
    <section className={styles.card} aria-label={t('taste.vibeCardHero.ariaLabel')}>
      <div className={styles.artStage}>
        <VibeCardArt id={vibeCardId} sizes="(min-width: 768px) 288px, 320px" />
        <div className={styles.blurLayer} aria-hidden="true" />
        <div className={styles.overlayText}>
          <p className={styles.eyebrow}>{t('taste.vibeCardHero.lastingIdentity')}</p>
          <h2 className={styles.cardTitle}>{vibeCard.nameTr}</h2>
          <p className={styles.cardDesc}>{narrative}</p>
        </div>
      </div>
    </section>
  )
}
