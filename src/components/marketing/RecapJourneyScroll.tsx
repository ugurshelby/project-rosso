'use client'

import { memo, useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from 'motion/react'
import { SHOWCASE_SCENES } from '@/lib/marketing/product-showcase'
import { preloadShowcaseImages } from '@/lib/marketing/preload-showcase-images'
import {
  accentAtProgress,
  canvasBackground,
  layerMotion,
} from '@/lib/marketing/scrolly-timeline'
import { ShowcaseMockup } from '@/components/marketing/showcase-mockups'
import styles from './recap-journey-scroll.module.css'

const SCENES = SHOWCASE_SCENES
const SCENE_COUNT = SCENES.length
const SCRUB_STEPS = SCENE_COUNT - 1
const AUTO_MS = 3000
const TRANSITION_S = 0.52
const EXIT_PX = 52
const ENTER_PX = 52
const CANVAS_STOPS = SCENES.map((s) => s.canvas)
const ACCENT_STOPS = SCENES.map((s) => s.accent)
const MODULE_LABELS = SCENES.map((s) => s.module)

type NavRef = { from: number; to: number; dir: 1 | -1 }

/** Aktif merkez ±1 — lazy-mount penceresi (en fazla 3–4 sahne DOM'da). */
function neighborIndices(center: number): number[] {
  const prev = (center - 1 + SCENE_COUNT) % SCENE_COUNT
  const next = (center + 1) % SCENE_COUNT
  return [prev, center, next]
}

function sceneMotion(
  index: number,
  from: number,
  to: number,
  blend: number,
  dir: 1 | -1,
): { opacity: number; x: number; scale: number } {
  if (from === to && index === from) {
    return { opacity: 1, x: 0, scale: 1 }
  }
  if (from === to) {
    return { opacity: 0, x: 0, scale: 0.965 }
  }
  if (index === from) {
    return {
      opacity: 1 - blend,
      x: -dir * blend * EXIT_PX,
      scale: 1 - blend * 0.04,
    }
  }
  if (index === to) {
    return {
      opacity: blend,
      x: dir * (1 - blend) * ENTER_PX,
      scale: 0.96 + blend * 0.04,
    }
  }
  return { opacity: 0, x: 0, scale: 0.965 }
}

function progressAtBlend(from: number, to: number, blend: number): number {
  const raw = (from + (to - from) * blend) / SCRUB_STEPS
  return Math.max(0, Math.min(1, raw))
}

function useSceneStyles(
  index: number,
  blend: MotionValue<number>,
  navRef: RefObject<NavRef>,
) {
  const layerOpacity = useTransform(blend, (b) => {
    const { from, to, dir } = navRef.current
    return sceneMotion(index, from, to, b, dir).opacity
  })

  const mockupTransform = useTransform(blend, (b) => {
    const { from, to, dir } = navRef.current
    const m = sceneMotion(index, from, to, b, dir)
    const progress = progressAtBlend(from, to, b)
    const parallax = layerMotion(progress, index, SCRUB_STEPS, 14, 12)
    return `translate3d(${m.x + parallax.x * 0.15}px, ${parallax.y * 0.12}px, 0) scale(${m.scale})`
  })

  const copyTransform = useTransform(blend, (b) => {
    const { from, to, dir } = navRef.current
    const m = sceneMotion(index, from, to, b, dir)
    return `translate3d(${m.x * 0.55}px, 0, 0)`
  })

  const copyOpacity = useTransform(blend, (b) => {
    const { from, to, dir } = navRef.current
    return sceneMotion(index, from, to, b, dir).opacity
  })

  return { layerOpacity, mockupTransform, copyTransform, copyOpacity }
}

const SceneLayer = memo(function SceneLayer({
  scene,
  index,
  blend,
  navRef,
}: {
  scene: (typeof SCENES)[number]
  index: number
  blend: MotionValue<number>
  navRef: RefObject<NavRef>
}) {
  const { layerOpacity, mockupTransform, copyTransform, copyOpacity } = useSceneStyles(
    index,
    blend,
    navRef,
  )

  const hidden = useTransform(layerOpacity, (v) => (v < 0.02 ? 'hidden' : 'visible'))
  const pointerEvents = useTransform(layerOpacity, (v) => (v < 0.02 ? 'none' : 'auto'))

  const [ariaHidden, setAriaHidden] = useState(index !== 0)
  useMotionValueEvent(layerOpacity, 'change', (v) => {
    setAriaHidden(v < 0.02)
  })

  return (
    <motion.div
      className={styles.sceneLayer}
      style={{ opacity: layerOpacity, visibility: hidden, pointerEvents }}
      aria-hidden={ariaHidden}
    >
      <motion.div
        className={styles.mockupStage}
        style={{ transform: mockupTransform, opacity: layerOpacity }}
      >
        <ShowcaseMockup sceneKey={scene.key} accent={scene.accent} />
      </motion.div>

      <motion.div
        className={styles.copyNarrative}
        style={{
          transform: copyTransform,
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
      <div
        className={styles.copyNarrative}
        style={{ ['--scene-accent' as string]: scene.accent }}
      >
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
  const sectionRef = useRef<HTMLElement>(null)
  const reduced = useReducedMotion() ?? false
  const blend = useMotionValue(1)
  const navRef = useRef<NavRef>({ from: 0, to: 0, dir: 1 })
  const [settledIndex, setSettledIndex] = useState(0)
  const [displayIndex, setDisplayIndex] = useState(0)
  const [isInView, setIsInView] = useState(false)
  const [isVisible, setIsVisible] = useState(true)
  const [isHovered, setIsHovered] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const [autoKey, setAutoKey] = useState(0)
  const [isAnimating, setIsAnimating] = useState(false)
  const autoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const autoPaused =
    reduced || !isInView || !isVisible || isHovered || isFocused || isAnimating

  const clearAutoTimer = useCallback(() => {
    if (autoTimerRef.current) {
      clearTimeout(autoTimerRef.current)
      autoTimerRef.current = null
    }
  }, [])

  const goToIndex = useCallback(
    (targetIndex: number, direction: 1 | -1) => {
      const from = settledIndex
      if (from === targetIndex || isAnimating) return

      navRef.current = { from, to: targetIndex, dir: direction }
      setIsAnimating(true)
      setDisplayIndex(targetIndex)
      clearAutoTimer()
      setAutoKey((k) => k + 1)
      blend.set(0)

      animate(blend, 1, {
        duration: reduced ? 0 : TRANSITION_S,
        ease: [0.16, 1, 0.3, 1],
        onComplete: () => {
          navRef.current = { from: targetIndex, to: targetIndex, dir: direction }
          setSettledIndex(targetIndex)
          setIsAnimating(false)
          setAutoKey((k) => k + 1)
        },
      })
    },
    [blend, clearAutoTimer, isAnimating, reduced, settledIndex],
  )

  const goNext = useCallback(() => {
    const next = (settledIndex + 1) % SCENE_COUNT
    goToIndex(next, 1)
  }, [goToIndex, settledIndex])

  const goPrev = useCallback(() => {
    const prev = (settledIndex - 1 + SCENE_COUNT) % SCENE_COUNT
    goToIndex(prev, -1)
  }, [goToIndex, settledIndex])

  useEffect(() => {
    if (autoPaused) {
      clearAutoTimer()
      return
    }

    autoTimerRef.current = setTimeout(() => {
      goNext()
    }, AUTO_MS)

    return clearAutoTimer
  }, [autoPaused, settledIndex, autoKey, goNext, clearAutoTimer])

  useEffect(() => {
    const el = sectionRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      ([entry]) => setIsInView(entry?.isIntersecting ?? false),
      { threshold: 0.35 },
    )
    observer.observe(el)

    if (!reduced) preloadShowcaseImages()

    return () => observer.disconnect()
  }, [reduced])

  useEffect(() => {
    const onVisibility = () => setIsVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!isFocused) return
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        goNext()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        goPrev()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [goNext, goPrev, isFocused])

  const canvasBg = useTransform(blend, (b) => {
    const { from, to } = navRef.current
    return canvasBackground(progressAtBlend(from, to, b), CANVAS_STOPS)
  })

  const vignette = useTransform(blend, (b) => {
    const { from, to } = navRef.current
    const progress = progressAtBlend(from, to, b)
    const accent = accentAtProgress(progress, ACCENT_STOPS)
    return `radial-gradient(ellipse 110% 75% at 48% 42%, color-mix(in srgb, ${accent} 26%, transparent), transparent 70%)`
  })

  const sharedOrb = useTransform(blend, (b) => {
    const { from, to } = navRef.current
    const progress = progressAtBlend(from, to, b)
    const drift = progress * SCRUB_STEPS - 3.5
    return `translate3d(${drift * -18}px, ${drift * 8}px, 0) scale(${1 + Math.abs(drift) * 0.02})`
  })

  const sharedOrbColor = useTransform(blend, (b) => {
    const { from, to } = navRef.current
    return accentAtProgress(progressAtBlend(from, to, b), ACCENT_STOPS)
  })

  const activeAccent = SCENES[displayIndex]?.accent ?? SCENES[0].accent
  const stepCounter = `${String(displayIndex + 1).padStart(2, '0')}/${String(SCENE_COUNT).padStart(2, '0')}`
  const moduleLabel = MODULE_LABELS[displayIndex] ?? MODULE_LABELS[0]

  const mountedSet = useMemo(() => {
    const s = new Set<number>()
    for (const i of neighborIndices(settledIndex)) s.add(i)
    for (const i of neighborIndices(displayIndex)) s.add(i)
    return s
  }, [settledIndex, displayIndex])

  const onPointerEnter = () => {
    if (window.matchMedia('(pointer: fine)').matches) setIsHovered(true)
  }

  const onPointerLeave = () => setIsHovered(false)

  const onDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: { offset: { x: number }; velocity: { x: number } },
  ) => {
    if (info.offset.x < -40 || info.velocity.x < -260) goNext()
    else if (info.offset.x > 40 || info.velocity.x > 260) goPrev()
  }

  if (reduced) {
    return (
      <div className={styles.staticRoot}>
        <header className={styles.bridgeHead}>
          <span className={styles.sectionTag}>Vitrin</span>
          <h2 className={styles.sectionTitle}>Sekiz modül, tek hikâye</h2>
          <p className={styles.sectionLead}>
            Sekiz modülü yatay vitrinde gez — her durakta Rosso&apos;nun bir yüzünü, gerçek
            arayüze benzeyen mockup&apos;larla gör.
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
      ref={sectionRef}
      className={styles.carouselSection}
      role="region"
      aria-roledescription="carousel"
      aria-label="Rosso modül vitrini"
      onFocusCapture={() => setIsFocused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setIsFocused(false)
      }}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      <header className={styles.bridgeHead}>
        <span className={styles.sectionTag}>Vitrin</span>
        <h2 className={styles.sectionTitle}>Sekiz modül, tek hikâye</h2>
        <p className={styles.sectionLead}>
          Uygulamanın içi böyle görünüyor. Bekle, kaydır veya okla — sekiz modül aynı
          ekosistemde.
        </p>
      </header>

      <div className={styles.stageShell}>
        <motion.div className={styles.canvasBg} style={{ backgroundColor: canvasBg }} aria-hidden />
        <motion.div className={styles.canvasVignette} style={{ background: vignette }} aria-hidden />
        <motion.div className={styles.canvasGrain} style={{ opacity: 0.022 }} aria-hidden />
        <motion.div
          className={styles.sharedOrb}
          style={{ transform: sharedOrb, backgroundColor: sharedOrbColor }}
          aria-hidden
        />

        <motion.div
          className={styles.stageCanvas}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.06}
          dragDirectionLock
          onDragEnd={onDragEnd}
        >
          {SCENES.map((scene, i) =>
            mountedSet.has(i) ? (
              <SceneLayer
                key={scene.key}
                scene={scene}
                index={i}
                blend={blend}
                navRef={navRef}
              />
            ) : null,
          )}
        </motion.div>

        <div
          className={styles.cinematicDock}
          style={{ ['--dock-accent' as string]: activeAccent }}
        >
          <div className={styles.dockRow}>
            <button
              type="button"
              className={styles.dockArrow}
              onClick={goPrev}
              aria-label="Önceki sahne"
            >
              <span className={styles.dockArrowGlyph} aria-hidden>‹</span>
            </button>

            <div className={styles.storyTrack} role="group" aria-label="Sahne ilerleme">
              <div className={styles.storyTrackGlow} aria-hidden />
              {SCENES.map((scene, i) => {
                const active = i === displayIndex
                const seen = i < settledIndex
                const dir: 1 | -1 =
                  i === settledIndex
                    ? 1
                    : (i - settledIndex + SCENE_COUNT) % SCENE_COUNT <= SCENE_COUNT / 2
                      ? 1
                      : -1
                return (
                  <button
                    key={scene.key}
                    type="button"
                    className={styles.storySegment}
                    aria-label={`${scene.module} sahnesine git`}
                    aria-current={active ? 'true' : undefined}
                    onClick={() => goToIndex(i, dir)}
                  >
                    <span
                      className={`${styles.storySegmentFill} ${active ? styles.storySegmentActive : ''} ${seen ? styles.storySegmentSeen : ''}`}
                      key={active && !autoPaused ? `seg-${i}-${autoKey}` : `seg-${i}`}
                      style={
                        active && !autoPaused
                          ? { animationDuration: `${AUTO_MS}ms` }
                          : undefined
                      }
                    />
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              className={styles.dockArrow}
              onClick={goNext}
              aria-label="Sonraki sahne"
            >
              <span className={styles.dockArrowGlyph} aria-hidden>›</span>
            </button>
          </div>

          <div className={styles.dockMeta}>
            <p className={styles.scrubBadge} aria-live="polite">{moduleLabel}</p>
            <span className={styles.stepCounter}>{stepCounter}</span>
          </div>
        </div>
      </div>
    </section>
  )
}
