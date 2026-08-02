'use client'

import { memo, useEffect, useRef, useState, type CSSProperties } from 'react'
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from 'motion/react'
import { SHOWCASE_SCENES } from '@/lib/marketing/product-showcase'
import { preloadShowcaseImages } from '@/lib/marketing/preload-showcase-images'
import {
  SCRUB_DEPTH,
  accentAtProgress,
  activeSceneIndex,
  badgeLabelAtProgress,
  canvasBackground,
  layerMotion,
  sceneEnterY,
  sceneExitY,
  sceneFade,
  sceneMountWindow,
  smoothScenePresence,
  timelineIndex,
} from '@/lib/marketing/scrolly-timeline'
import { ShowcaseMockup } from '@/components/marketing/showcase-mockups'
import styles from './recap-journey-scroll.module.css'

const SCENES = SHOWCASE_SCENES
const SCENE_COUNT = SCENES.length
const SCRUB_STEPS = SCENE_COUNT - 1
const CANVAS_STOPS = SCENES.map((s) => s.canvas)
const ACCENT_STOPS = SCENES.map((s) => s.accent)
const MODULE_LABELS = SCENES.map((s) => s.module)

function useMountedScenes(progress: MotionValue<number>) {
  const [mounted, setMounted] = useState<ReadonlySet<number>>(() => new Set([0]))
  const mountedRef = useRef(mounted)

  useEffect(() => {
    mountedRef.current = mounted
  }, [mounted])

  useEffect(() => {
    const sync = (p: number) => {
      const next = new Set<number>()
      for (let i = 0; i < SCENE_COUNT; i++) {
        if (sceneMountWindow(p, i, SCRUB_STEPS)) next.add(i)
      }
      const prev = mountedRef.current
      if (next.size === prev.size && [...next].every((i) => prev.has(i))) return
      mountedRef.current = next
      setMounted(next)
    }

    sync(progress.get())
    const unsub = progress.on('change', sync)
    return () => unsub()
  }, [progress])

  return mounted
}

/**
 * A-FAZ 0.3 (2026-08-02) — E7: geçiş "soluk crossfade" idi.
 *
 * İki değişiklik:
 *   1. Opaklık `sceneFade` ile keskinleştirildi — iki sahne daha kısa süre
 *      yarı yarıya görünür, devir teslim net olur.
 *   2. Dikey hareket YÖNLÜ: giden sahne yukarı süzülür (`sceneExitY`), gelen
 *      sahne alttan yükselir (`sceneEnterY`). Eskiden `layerMotion.y` her iki
 *      yönde aynıydı; göz bunu hareket değil bulanıklık olarak okuyordu.
 *
 * Copy mockup'la SENKRON hareket eder (aynı yön, daha kısa mesafe) —
 * ikisi tek kompozisyon gibi girip çıksın.
 */
function useLayerTransforms(progress: MotionValue<number>, index: number) {
  const presence = useTransform(progress, (p) => sceneFade(p, index, SCRUB_STEPS))

  const mockup = useTransform(progress, (p) => {
    const m = layerMotion(p, index, SCRUB_STEPS, SCRUB_DEPTH.visual, 28)
    const pres = smoothScenePresence(p, index, SCRUB_STEPS)
    const scale = 0.94 + pres * 0.06
    const dirY = sceneExitY(p, index, SCRUB_STEPS, 72) + sceneEnterY(p, index, SCRUB_STEPS, 72)
    return `translate3d(${m.x * 0.28}px, ${m.y * 0.4 + dirY}px, 0) scale(${scale})`
  })

  const copy = useTransform(progress, (p) => {
    const m = layerMotion(p, index, SCRUB_STEPS, SCRUB_DEPTH.copy, 18)
    const dirY = sceneExitY(p, index, SCRUB_STEPS, 44) + sceneEnterY(p, index, SCRUB_STEPS, 44)
    return `translate3d(0, ${m.y * 0.35 + dirY}px, 0)`
  })

  const copyOpacity = useTransform(progress, (p) => sceneFade(p, index, SCRUB_STEPS))

  return { presence, mockup, copy, copyOpacity }
}

const SceneLayer = memo(function SceneLayer({
  scene,
  index,
  progress,
  mounted,
}: {
  scene: (typeof SCENES)[number]
  index: number
  progress: MotionValue<number>
  mounted: boolean
}) {
  const { presence, mockup, copy, copyOpacity } = useLayerTransforms(progress, index)
  const hidden = useTransform(presence, (v) => (v < 0.015 ? 'hidden' : 'visible'))
  const pointerEvents = useTransform(presence, (v) => (v < 0.015 ? 'none' : 'auto'))

  // ⚠ 2026-07-31: `aria-hidden={index !== 0}` STATİKTİ — kullanıcı 4. sahnedeyken
  // ekran okuyucu hâlâ 1. sahneyi okuyor, görünen sahneler gizli işaretliydi.
  // Görünürlükle aynı eşiğe bağlandı: görünen sahne okunur, gizli olan okunmaz.
  const [ariaHidden, setAriaHidden] = useState(index !== 0)
  useMotionValueEvent(presence, 'change', (v) => {
    setAriaHidden(v < 0.015)
  })

  return (
    <motion.div
      className={styles.sceneLayer}
      style={{ opacity: presence, visibility: hidden, pointerEvents }}
      aria-hidden={ariaHidden}
    >
      <motion.div
        className={styles.mockupStage}
        style={{ transform: mockup, opacity: presence }}
      >
        {mounted ? <ShowcaseMockup sceneKey={scene.key} accent={scene.accent} /> : null}
      </motion.div>

      <motion.div
        className={styles.copyNarrative}
        style={{
          transform: copy,
          opacity: copyOpacity,
          ['--scene-accent' as string]: scene.accent,
        }}
      >
        <span className={styles.moduleChip}>{scene.module}</span>
        <span className={styles.eyebrow}>{scene.eyebrow}</span>
        <h3 className={styles.sceneTitle}>{scene.title}</h3>
        <p className={styles.sceneHook}>{scene.hook}</p>
        <p className={styles.sceneBody}>{scene.body}</p>
      </motion.div>
    </motion.div>
  )
})

function StaticScene({ scene }: { scene: (typeof SCENES)[number] }) {
  return (
    <article className={styles.staticScene}>
      <div className={styles.staticMockup}>
        <ShowcaseMockup sceneKey={scene.key} accent={scene.accent} />
      </div>
      <div className={styles.copyNarrative} style={{ ['--scene-accent' as string]: scene.accent } as CSSProperties}>
        <span className={styles.moduleChip}>{scene.module}</span>
        <span className={styles.eyebrow}>{scene.eyebrow}</span>
        <h3 className={styles.sceneTitle}>{scene.title}</h3>
        <p className={styles.sceneHook}>{scene.hook}</p>
        <p className={styles.sceneBody}>{scene.body}</p>
      </div>
    </article>
  )
}

export function RecapJourneyScroll() {
  const pinRef = useRef<HTMLElement>(null)
  const reduced = useReducedMotion() ?? false

  const { scrollYProgress } = useScroll({
    target: pinRef,
    offset: ['start start', 'end end'],
  })

  const mountedScenes = useMountedScenes(scrollYProgress)

  useEffect(() => {
    const el = pinRef.current
    if (!el || reduced) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) preloadShowcaseImages()
      },
      { rootMargin: '240px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [reduced])

  const canvasBg = useTransform(scrollYProgress, (p) => canvasBackground(p, CANVAS_STOPS))
  const vignette = useTransform(scrollYProgress, (p) => {
    const accent = accentAtProgress(p, ACCENT_STOPS)
    return `radial-gradient(ellipse 110% 75% at 48% 42%, color-mix(in srgb, ${accent} 24%, transparent), transparent 70%)`
  })
  const sharedOrb = useTransform(scrollYProgress, (p) => {
    const drift = timelineIndex(p, SCRUB_STEPS) - 3.5
    return `translate3d(${drift * -18}px, ${drift * 8}px, 0) scale(${1 + Math.abs(drift) * 0.02})`
  })
  const sharedOrbColor = useTransform(scrollYProgress, (p) => accentAtProgress(p, ACCENT_STOPS))
  const grainOpacity = useTransform(scrollYProgress, [0, 0.08], [0.04, 0.022])
  const chromeOpacity = useTransform(scrollYProgress, [0, 0.04], [0.92, 1])
  const cueOpacity = useTransform(scrollYProgress, [0, 0.06], [1, 0])
  const moduleLabel = useTransform(scrollYProgress, (p) =>
    badgeLabelAtProgress(p, MODULE_LABELS, SCRUB_STEPS),
  )
  const stepCounter = useTransform(scrollYProgress, (p) => {
    const step = activeSceneIndex(p, SCRUB_STEPS) + 1
    return `${String(step).padStart(2, '0')}/${String(SCENE_COUNT).padStart(2, '0')}`
  })

  if (reduced) {
    return (
      <div className={styles.staticRoot}>
        <header className={styles.bridgeHead}>
          <span className={styles.sectionTag}>Vitrin</span>
          <h2 className={styles.sectionTitle}>Sekiz modül, tek hikâye</h2>
          <p className={styles.sectionLead}>
            Aşağı kaydır — her durakta Rosso&apos;nun bir yüzünü, gerçek arayüze benzeyen
            mockup&apos;larla gör.
          </p>
        </header>
        <div className={styles.staticStack}>
          {SCENES.map((scene) => (
            <StaticScene key={scene.key} scene={scene} />
          ))}
        </div>
      </div>
    )
  }

  return (
    <section
      ref={pinRef}
      className={styles.pinSection}
      style={{ ['--scene-count' as string]: SCENE_COUNT }}
      aria-label="Rosso modül vitrini"
    >
      <header className={styles.bridgeHead}>
        <span className={styles.sectionTag}>Vitrin</span>
        <h2 className={styles.sectionTitle}>Sekiz modül, tek hikâye</h2>
        <p className={styles.sectionLead}>
          Aşağı kaydır — her durakta Rosso&apos;nun bir yüzünü, gerçek arayüze benzeyen
          mockup&apos;larla gör.
        </p>
      </header>

      <div className={styles.stickyStage}>
        <motion.div className={styles.canvasBg} style={{ backgroundColor: canvasBg }} aria-hidden />
        <motion.div className={styles.canvasVignette} style={{ background: vignette }} aria-hidden />
        <motion.div className={styles.canvasGrain} style={{ opacity: grainOpacity }} aria-hidden />
        <motion.div
          className={styles.sharedOrb}
          style={{ transform: sharedOrb, backgroundColor: sharedOrbColor }}
          aria-hidden
        />

        <div className={styles.stageCanvas}>
          {SCENES.map((scene, i) => (
            <SceneLayer
              key={scene.key}
              scene={scene}
              index={i}
              progress={scrollYProgress}
              mounted={mountedScenes.has(i)}
            />
          ))}
        </div>

        <motion.div className={styles.stageChrome} style={{ opacity: chromeOpacity }}>
          <div className={styles.storyRail} aria-hidden>
            <div className={styles.storyRailTrack}>
              <motion.div className={styles.storyRailFill} style={{ scaleX: scrollYProgress }} />
            </div>
            <motion.span className={styles.stepCounter}>{stepCounter}</motion.span>
          </div>
          <motion.p className={styles.scrubBadge} aria-live="polite">
            {moduleLabel}
          </motion.p>
        </motion.div>

        <motion.div className={styles.scrollCue} style={{ opacity: cueOpacity }}>
          <span className={styles.scrollCueLine} />
          <span className={styles.scrollCueText}>Kaydır</span>
        </motion.div>
      </div>
    </section>
  )
}
