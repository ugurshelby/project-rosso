'use client'

import { useState } from 'react'
import {
  VIBE_SECTION_COPY,
  VIBE_SHOWCASE_CARDS,
  type VibeCardKey,
} from '@/lib/marketing/product-showcase'
import type { Dil } from '@/lib/marketing/dil'
import { SOZLUK } from '@/lib/marketing/sozluk'
import { VibeMockup } from '@/components/marketing/showcase-mockups'
import styles from './recap-journey-scroll.module.css'

/**
 * Vibe kartları vitrini — sol yelpaze, sol üst dinamik 3-tonlu gösterge ve sağ panel tam senkronize.
 */
export function RecapJourneyScroll({ dil = 'tr' }: { dil?: Dil }) {
  const [activeVibeId, setActiveVibeId] = useState<VibeCardKey>('synthwave-romantic')
  const kopya = VIBE_SECTION_COPY[dil]

  const activeCard =
    VIBE_SHOWCASE_CARDS.find((card) => card.id === activeVibeId) ??
    VIBE_SHOWCASE_CARDS[1]

  return (
    <section className={styles.staticShowcase} aria-label={SOZLUK[dil].vibe.bolumEtiketi}>
      <header className={styles.bridgeHead}>
        <span className={styles.sectionTag}>{kopya.sectionTag}</span>
        <h2 className={styles.sectionTitle}>{kopya.title}</h2>
        <p className={styles.sectionLead}>{kopya.lead}</p>
      </header>

      <div
        className={styles.featuredStage}
        style={{ ['--scene-accent' as string]: activeCard.accent }}
      >
        <div className={styles.featuredAtmosphere} aria-hidden>
          <div className={styles.featuredSpot} />
          <div className={styles.featuredFloorGlow} />
        </div>

        <div className={styles.featuredMockup}>
          <VibeMockup
            accent={activeCard.accent}
            dotColors={activeCard.dotColors}
            activeVibeId={activeVibeId}
            onSelectVibe={(id) => setActiveVibeId(id as VibeCardKey)}
            dil={dil}
          />
        </div>

        <div className={styles.featuredCopy}>
          <div key={activeCard.id} className={styles.copyContent}>
            <span className={styles.eyebrow}>{activeCard.label}</span>
            <h3 className={styles.vibeTitle}>{activeCard.name}</h3>
            <p className={styles.sceneHook}>
              {dil === 'tr' ? activeCard.descriptionTr : activeCard.descriptionEn}
            </p>
          </div>

          {/* Sade karakter seçici — kart yelpazesiyle çift yönlü senkron */}
          <div className={styles.vibeSelector} role="tablist" aria-label={kopya.sectionTag}>
            {VIBE_SHOWCASE_CARDS.map((card) => {
              const isSelected = card.id === activeCard.id
              return (
                <button
                  key={card.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`${styles.vibeSelectorBtn} ${isSelected ? styles.vibeSelectorBtnActive : ''}`}
                  style={{ ['--pill-accent' as string]: card.accent }}
                  onClick={() => setActiveVibeId(card.id)}
                >
                  <span className={styles.vibeSelectorDot} aria-hidden />
                  <span>{card.name}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
