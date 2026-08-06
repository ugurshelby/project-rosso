'use client'

import { memo, useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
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
  SCRUB_DEPTH,
  accentAtProgress,
  badgeLabelAtProgress,
  canvasBackground,
  carouselProgressForBackground,
  carouselSceneEnterX,
  carouselSceneExitX,
  carouselSceneFade,
  carouselSceneMountWindow,
  layerMotion,
} from '@/lib/marketing/scrolly-timeline'
import { ShowcaseMockup } from '@/components/marketing/showcase-mockups'
import styles from './recap-journey-scroll.module.css'

const SCENES = SHOWCASE_SCENES
const SCENE_COUNT = SCENES.length
const SCRUB_STEPS = SCENE_COUNT - 1
const AUTO_MS = 5000
const TRANSITION_S = 0.65
const CANVAS_STOPS = SCENES.map((s) => s.canvas)
const ACCENT_STOPS = SCENES.map((s) => s.accent)
const MODULE_LABELS = SCENES.map((s) => s.module)

function useMountedScenes(timelinePos: MotionValue<number>) {
  const [mounted, setMounted] = useState<ReadonlySet<number>>(() => new Set([0]))
  const mountedRef = useRef(mounted)

  useEffect(() => {
    mountedRef.current = mounted
  }, [mounted])

  useEffect(() => {
    const sync = (pos: number) => {
      const next = new Set<number>()
      for (let i = 0; i < SCENE_COUNT; i++) {
        if (carouselSceneMountWindow(pos, i, SCENE_COUNT)) next.add(i)
      }
      const prev = mountedRef.current
      if (next.size === prev.size && [...next].every((i) => prev.has(i))) return
      mountedRef.current = next
      setMounted(next)
    }

    sync(timelinePos.get())
    const unsub = timelinePos.on('change', sync)
    return () => unsub()
  }, [timelinePos])

  return mounted
}

function useLayerTransforms(timelinePos: MotionValue<number>, index: number) {
  const presence = useTransform(timelinePos, (pos) =>
    carouselSceneFade(pos, index, SCENE_COUNT),
  )

  const mockup = useTransform(timelinePos, (pos) => {
    const progress = carouselProgressForBackground(pos, SCRUB_STEPS)
    const m = layerMotion(progress, index, SCRUB_STEPS, SCRUB_DEPTH.visual, 28)
    const pres = carouselSceneFade(pos, index, SCENE_COUNT)
    const scale = 0.94 + pres * 0.06
    const dirX =
      carouselSceneExitX(pos, index, SCENE_COUNT, 72) +
      carouselSceneEnterX(pos, index, SCENE_COUNT, 72)
    return `translate3d(${m.x * 0.28 + dirX}px, ${m.y * 0.4}px, 0) scale(${scale})`
  })

  const copy = useTransform(timelinePos, (pos) => {
    const progress = carouselProgressForBackground(pos, SCRUB_STEPS)
    const m = layerMotion(progress, index, SCRUB_STEPS, SCRUB_DEPTH.copy, 18)
  return `translate3d(0, ${m.y * 0.35}px, 0)`
  })

  const copyOpacity = useTransform(timelinePos, (pos) =>
    carouselSceneFade(pos, index, SCENE_COUNT),
  )

  return { presence, mockup, copy, copyOpacity }
}

const SceneLayer = memo(function SceneLayer({
  scene,
  index,
  timelinePos,
  mounted,
}: {
  scene: (typeof SCENES)[number]
  index: number
  timelinePos: MotionValue<number>
  mounted: boolean
}) {
  const { presence, mockup, copy, copyOpacity } = useLayerTransforms(timelinePos, index)
  const hidden = useTransform(presence, (v) => (v < 0.015 ? 'hidden' : 'visible'))
  const pointerEvents = useTransform(presence, (v) => (v < 0.015 ? 'none' : 'auto'))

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
      <div
        className={styles.copyNarrative}
        style={{ ['--scene-accent' as string]: scene.accent } as CSSProperties}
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

function resolveCarouselTarget(
  from: number,
  to: number,
  direction: 1 | -1,
): { animTo: number; snapTo: number } {
  if (from === to) return { animTo: from, snapTo: from }

  if (direction === 1 && from === SCRUB_STEPS && to === 0) {
    return { animTo: SCENE_COUNT, snapTo: 0 }
  }
  if (direction === -1 && from === 0 && to === SCRUB_STEPS) {
    return { animTo: -1, snapTo: SCRUB_STEPS }
  }

  return { animTo: to, snapTo: to }
}

export function RecapJourneyScroll() {
  const sectionRef = useRef<HTMLElement>(null)
  const reduced = useReducedMotion() ?? false
  const timelinePos = useMotionValue(0)
  const [settledIndex, setSettledIndex] = useState(0)
  const [isInView, setIsInView] = useState(false)
  const [isVisible, setIsVisible] = useState(true)
  const [isHovered, setIsHovered] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const [autoKey, setAutoKey] = useState(0)
  const [isAnimating, setIsAnimating] = useState(false)
  const autoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const mountedScenes = useMountedScenes(timelinePos)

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

      const { animTo, snapTo } = resolveCarouselTarget(from, targetIndex, direction)
      setIsAnimating(true)
      clearAutoTimer()
      setAutoKey((k) => k + 1)
      timelinePos.set(from)

      animate(timelinePos, animTo, {
        duration: reduced ? 0 : TRANSITION_S,
        ease: [0.32, 0.72, 0, 1],
        onComplete: () => {
          timelinePos.set(snapTo)
          setSettledIndex(snapTo)
          setIsAnimating(false)
          setAutoKey((k) => k + 1)
        },
      })
    },
    [clearAutoTimer, isAnimating, reduced, settledIndex, timelinePos],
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

  const canvasBg = useTransform(timelinePos, (pos) => {
    const p = carouselProgressForBackground(pos, SCRUB_STEPS)
    return canvasBackground(p, CANVAS_STOPS)
  })

  const vignette = useTransform(timelinePos, (pos) => {
    const p = carouselProgressForBackground(pos, SCRUB_STEPS)
    const accent = accentAtProgress(p, ACCENT_STOPS)
    return `radial-gradient(ellipse 110% 75% at 48% 42%, color-mix(in srgb, ${accent} 24%, transparent), transparent 70%)`
  })

  const sharedOrb = useTransform(timelinePos, (pos) => {
    const p = carouselProgressForBackground(pos, SCRUB_STEPS)
    const drift = p * SCRUB_STEPS - 3.5
    return `translate3d(${drift * -18}px, ${drift * 8}px, 0) scale(${1 + Math.abs(drift) * 0.02})`
  })

  const sharedOrbColor = useTransform(timelinePos, (pos) => {
    const p = carouselProgressForBackground(pos, SCRUB_STEPS)
    return accentAtProgress(p, ACCENT_STOPS)
  })

  const moduleLabel = useTransform(timelinePos, (pos) => {
    const p = carouselProgressForBackground(pos, SCRUB_STEPS)
    return badgeLabelAtProgress(p, MODULE_LABELS, SCRUB_STEPS)
  })

  const stepCounter = `${String(settledIndex + 1).padStart(2, '0')}/${String(SCENE_COUNT).padStart(2, '0')}`

  const onPointerEnter = () => {
    if (window.matchMedia('(pointer: fine)').matches) setIsHovered(true)
  }

  const onPointerLeave = () => setIsHovered(false)

  const onDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: { offset: { x: number }; velocity: { x: number } },
  ) => {
    if (info.offset.x < -48 || info.velocity.x < -280) goNext()
    else if (info.offset.x > 48 || info.velocity.x > 280) goPrev()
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
          Otomatik akan vitrin — her durakta Rosso&apos;nun bir yüzünü, gerçek arayüze benzeyen
          mockup&apos;larla gör. Kaydır veya oklarla geç.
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
          dragElastic={0.08}
          dragDirectionLock
          onDragEnd={onDragEnd}
        >
          {SCENES.map((scene, i) => (
            <SceneLayer
              key={scene.key}
              scene={scene}
              index={i}
              timelinePos={timelinePos}
              mounted={mountedScenes.has(i)}
            />
          ))}
        </motion.div>

        <div className={styles.stageChrome}>
          <div className={styles.carouselControls}>
            <button
              type="button"
              className={styles.navButton}
              onClick={goPrev}
              aria-label="Önceki sahne"
            >
              <ChevronLeft size={20} strokeWidth={2.25} aria-hidden />
            </button>

            <div className={styles.dotRail} role="group" aria-label="Sahne seçici">
              {SCENES.map((scene, i) => {
                const active = i === settledIndex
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
                    className={styles.dotButton}
                    aria-label={`${scene.module} sahnesine git`}
                    aria-current={active ? 'true' : undefined}
                    onClick={() => goToIndex(i, dir)}
                  >
                    <span
                      className={`${styles.dot} ${active ? styles.dotActive : ''}`}
                      key={active ? `dot-${i}-${autoKey}` : `dot-${i}`}
                      style={
                        active && !autoPaused
                          ? ({ animationDuration: `${AUTO_MS}ms` } as CSSProperties)
                          : undefined
                      }
                    />
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              className={styles.navButton}
              onClick={goNext}
              aria-label="Sonraki sahne"
            >
              <ChevronRight size={20} strokeWidth={2.25} aria-hidden />
            </button>
          </div>

          <div className={styles.chromeMeta}>
            <span className={styles.stepCounter}>{stepCounter}</span>
            <motion.p className={styles.scrubBadge} aria-live="polite">
              {moduleLabel}
            </motion.p>
          </div>
        </div>
      </div>
    </section>
  )
}
