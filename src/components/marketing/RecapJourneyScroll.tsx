import { SHOWCASE_SCENES } from '@/lib/marketing/product-showcase'
import { ShowcaseMockup } from '@/components/marketing/showcase-mockups'
import styles from './recap-journey-scroll.module.css'

const VIBE_SCENE = SHOWCASE_SCENES.find((scene) => scene.key === 'vibe')!

/**
 * Statik Vibe kartları vitrini — tek ekran, seçici yok.
 */
export function RecapJourneyScroll() {
  return (
    <section className={styles.staticShowcase} aria-label="Vibe kartları vitrini">
      <header className={styles.bridgeHead}>
        <span className={styles.sectionTag}>Vibe kartları</span>
        <h2 className={styles.sectionTitle}>{VIBE_SCENE.title}</h2>
        <p className={styles.sectionLead}>{VIBE_SCENE.body}</p>
      </header>

      <div
        className={styles.featuredStage}
        style={{ ['--scene-accent' as string]: VIBE_SCENE.accent }}
      >
        <div className={styles.featuredAtmosphere} aria-hidden>
          <div className={styles.featuredSpot} />
          <div className={styles.featuredFloorGlow} />
        </div>
        <div className={styles.featuredMockup}>
          <ShowcaseMockup sceneKey="vibe" accent={VIBE_SCENE.accent} />
        </div>
        <div className={styles.featuredCopy}>
          <span className={styles.eyebrow}>{VIBE_SCENE.eyebrow}</span>
          <p className={styles.sceneHook}>{VIBE_SCENE.hook}</p>
        </div>
      </div>
    </section>
  )
}
