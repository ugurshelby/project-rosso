'use client'

import { useState } from 'react'
import {
  SHOWCASE_SCENES,
  VIBE_SHOWCASE_CARDS,
  type VibeCardKey,
} from '@/lib/marketing/product-showcase'
import { ShowcaseMockup } from '@/components/marketing/showcase-mockups'
import styles from './recap-journey-scroll.module.css'

const VIBE_SCENE = SHOWCASE_SCENES.find((scene) => scene.key === 'vibe')!

/**
 * Vibe kartları vitrini — sol yelpaze ile sağ panel senkronize, sinematik geçiş.
 */
export function RecapJourneyScroll() {
  const [activeVibeId, setActiveVibeId] = useState<VibeCardKey>('synthwave-romantic')

  const activeCard =
    VIBE_SHOWCASE_CARDS.find((card) => card.id === activeVibeId) ??
    VIBE_SHOWCASE_CARDS[1]

  return (
    <section className={styles.staticShowcase} aria-label="Vibe kartları vitrini">
      <header className={styles.bridgeHead}>
        <span className={styles.sectionTag}>Vibe kartları</span>
        <h2 className={styles.sectionTitle}>{VIBE_SCENE.title}</h2>
        <p className={styles.sectionLead}>{VIBE_SCENE.body}</p>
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
          <ShowcaseMockup
            sceneKey="vibe"
            accent={activeCard.accent}
            activeVibeId={activeVibeId}
            onSelectVibe={(id) => setActiveVibeId(id as VibeCardKey)}
          />
        </div>
        <div className={styles.featuredCopy}>
          <div key={activeCard.id} className={styles.copyContent}>
            <span className={styles.eyebrow}>{activeCard.label}</span>
            <h3 className={styles.vibeTitle}>{activeCard.name}</h3>
            <p className={styles.sceneHook}>{activeCard.descriptionTr}</p>
          </div>
        </div>
      </div>
    </section>
  )
}
