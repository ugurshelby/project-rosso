import { VibeCardArt } from '@/components/vibe-cards/vibe-card-art'
import { VIBE_CARDS, pickVibeCardId, type VibeCardId } from '@/lib/vibe-cards/data'
import styles from './vibe-card-hero.module.css'

interface VibeCardHeroProps {
  /** Deterministik fallback anahtarı (ör. user id) — `vibeCardId` verilmezse kullanılır. */
  seed: string
  /** Gerçek sinyal eşleştirmesiyle seçilmiş kart (matchVibeCard). Verilirse seed yerine bu. */
  vibeCardId?: VibeCardId
}

/**
 * Taste sayfası — Vibe Kartı kalıcı kimlik gösterimi (Efendim onayı 2026-07-11).
 * Recap'in dönemsel kapanış kartındaki aynı görsel dilini, kalıcı kimlik bağlamında
 * tekrar kullanır (bkz. `src/components/story-deck/cards/closing-card.tsx`).
 */
export function VibeCardHero({ seed, vibeCardId: matched }: VibeCardHeroProps) {
  const vibeCardId = matched ?? pickVibeCardId(seed)
  const vibeCard = VIBE_CARDS[vibeCardId]

  return (
    <section className={styles.card} aria-label="Vibe Kartı">
      {/* Progressive blur sahnesi (design-techniques/progressive-blur-card-design.md):
          sanat eseri tam genişlik; alt bölgede kademeli backdrop-blur + koyu
          gradyan — metin her görselde garantili kontrastla okunur. */}
      <div className={styles.artStage}>
        <VibeCardArt id={vibeCardId} />
        <div className={styles.blurLayer} aria-hidden />
        <div className={styles.scrim} aria-hidden />
        <div className={styles.overlayText}>
          <p className={styles.eyebrow}>Kalıcı Kimlik</p>
          <p className={styles.name}>{vibeCard.nameTr}</p>
        </div>
      </div>
      <p className={styles.desc}>
        Dinleme geçmişin bu vibe&apos;ı taşıyor. Bu senin uzun vadeli dinleyici kimliğin — dönemsel recap&apos;lerinden bağımsız, zaman içinde değişebilir.
      </p>
    </section>
  )
}
