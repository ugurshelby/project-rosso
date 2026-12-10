'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import Image from 'next/image'
import type { Dil } from '@/lib/marketing/dil'
import marketingStyles from '@/app/(marketing)/marketing.module.css'
import styles from './hero-ambient-image.module.css'

type HeroLayerId = 'deep-horizon' | 'mid-back' | 'upper-right' | 'focal-center' | 'lower-front'
type ViewportMode = 'mobile' | 'tablet' | 'desktop'

interface HeroVibeLayer {
  id: HeroLayerId
  src: string
  className: string
  priority?: boolean
  sizes: string
  introDelayMs: number
  /** Kamera paralaks derinlik çarpanı (0.25 uzak → 1.0 yakın ön plan). */
  depth: number
  /** Scroll hızına bağlı dikey eğim (deg). */
  velPitchDeg: number
}

const HERO_VIBE_LAYERS: readonly HeroVibeLayer[] = [
  {
    id: 'deep-horizon',
    src: '/vibe-cards/twilight-terraced-hills-monolith.webp',
    className: styles.layerDeepHorizon,
    sizes: '(max-width: 640px) 32vw, (max-width: 1080px) 18vw, 240px',
    introDelayMs: 280,
    depth: 0.25,
    velPitchDeg: 2.2,
  },
  {
    id: 'mid-back',
    src: '/vibe-cards/night-melancholist.webp',
    className: styles.layerMidBack,
    sizes: '(max-width: 640px) 35vw, (max-width: 1080px) 20vw, 260px',
    introDelayMs: 210,
    depth: 0.45,
    velPitchDeg: 3.2,
  },
  {
    id: 'upper-right',
    src: '/vibe-cards/stormbearer.webp',
    className: styles.layerUpperRight,
    sizes: '(max-width: 640px) 33vw, (max-width: 1080px) 22vw, 300px',
    introDelayMs: 70,
    depth: 0.85,
    velPitchDeg: 4.5,
  },
  {
    id: 'focal-center',
    src: '/vibe-cards/synthwave-romantic.webp',
    className: styles.layerFocal,
    priority: true,
    sizes: '(max-width: 640px) 54vw, (max-width: 1080px) 32vw, 400px',
    introDelayMs: 0,
    depth: 0.75,
    velPitchDeg: 3.8,
  },
  {
    id: 'lower-front',
    src: '/vibe-cards/neon-drifter.webp',
    className: styles.layerLowerFront,
    sizes: '(max-width: 640px) 35vw, (max-width: 1080px) 21vw, 270px',
    introDelayMs: 140,
    depth: 1.0,
    velPitchDeg: 5.5,
  },
] as const

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 === edge0) return x >= edge1 ? 1 : 0
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

function easeOutCubic(t: number): number {
  const c = clamp(t, 0, 1)
  return 1 - Math.pow(1 - c, 3)
}

function easeInOutCubic(t: number): number {
  const c = clamp(t, 0, 1)
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2
}

interface LayerPose {
  x: number
  y: number
  scale: number
  rotateZ: number
  rotateY: number
  rotateX: number
  opacity: number
}

function computeMobileLayerPose(id: HeroLayerId, p: number, vw: number, vh: number): LayerPose {
  switch (id) {
    case 'focal-center': {
      const t1 = easeInOutCubic(smoothstep(0, 0.56, p))
      const t2 = easeInOutCubic(smoothstep(0.66, 1.0, p))
      return {
        x: 0,
        y: -vh * 0.2 * t1 + -vh * 0.11 * t2,
        scale: lerp(1.0, 1.18, t1) + lerp(0, -0.06, t2),
        rotateZ: lerp(-2, 0, t1),
        rotateY: lerp(-4, 0, t1),
        rotateX: 0,
        opacity: lerp(0.98, 1.0, t1) * (1 - 0.56 * t2),
      }
    }
    case 'lower-front': {
      const t = easeOutCubic(smoothstep(0, 0.76, p))
      const fade = 1 - smoothstep(0.28, 0.72, p)
      return {
        x: -vw * 0.34 * t,
        y: vh * 0.1 * t,
        scale: lerp(0.98, 1.24, t),
        rotateZ: lerp(-7, -19, t),
        rotateY: lerp(6, 18, t),
        rotateX: 0,
        opacity: lerp(0.9, 0.96, smoothstep(0, 0.18, p)) * fade,
      }
    }
    case 'mid-back': {
      const t = easeOutCubic(smoothstep(0, 0.78, p))
      const fade = 1 - smoothstep(0.3, 0.76, p)
      return {
        x: vw * 0.34 * t,
        y: vh * 0.08 * t,
        scale: lerp(0.96, 1.22, t),
        rotateZ: lerp(8, 20, t),
        rotateY: lerp(-6, -18, t),
        rotateX: 0,
        opacity: lerp(0.84, 0.92, smoothstep(0, 0.2, p)) * fade,
      }
    }
    case 'upper-right': {
      const t = easeOutCubic(smoothstep(0, 0.8, p))
      const fade = 1 - smoothstep(0.32, 0.78, p)
      return {
        x: vw * 0.3 * t,
        y: -vh * 0.22 * t,
        scale: lerp(0.95, 1.2, t),
        rotateZ: lerp(6, 18, t),
        rotateY: lerp(-7, -18, t),
        rotateX: 0,
        opacity: lerp(0.78, 0.9, smoothstep(0, 0.2, p)) * fade,
      }
    }
    case 'deep-horizon': {
      const t = easeOutCubic(smoothstep(0, 0.82, p))
      const fade = 1 - smoothstep(0.34, 0.8, p)
      return {
        x: -vw * 0.28 * t,
        y: -vh * 0.2 * t,
        scale: lerp(0.94, 1.16, t),
        rotateZ: lerp(-8, -19, t),
        rotateY: lerp(7, 16, t),
        rotateX: 0,
        opacity: lerp(0.72, 0.86, smoothstep(0, 0.22, p)) * fade,
      }
    }
  }
}

function computeLayerPose(
  id: HeroLayerId,
  p: number,
  vw: number,
  vh: number,
  mode: ViewportMode,
): LayerPose {
  if (mode === 'mobile') {
    return computeMobileLayerPose(id, p, vw, vh)
  }

  const focalTargetX = mode === 'tablet' ? -vw * 0.185 : -vw * 0.155

  switch (id) {
    case 'focal-center': {
      const t1 = easeInOutCubic(smoothstep(0, 0.56, p))
      const t2 = easeInOutCubic(smoothstep(0.68, 1.0, p))
      return {
        x: lerp(0, focalTargetX, t1),
        y: lerp(0, -vh * 0.04, t1) + lerp(0, -vh * 0.14, t2),
        scale: lerp(1.0, 1.18, t1) + lerp(0, -0.06, t2),
        rotateZ: lerp(-2.5, 0, t1) + lerp(0, 1.2, t2),
        rotateY: lerp(-5, 0, t1),
        rotateX: 0,
        opacity: lerp(0.98, 1.0, t1) * (1 - 0.58 * t2),
      }
    }
    case 'lower-front': {
      const t = easeOutCubic(smoothstep(0, 0.72, p))
      const fade = 1 - smoothstep(0.22, 0.56, p)
      return {
        x: -vw * 0.18 * t,
        y: vh * 0.05 * t,
        scale: lerp(0.99, 1.28, t),
        rotateZ: lerp(-6, -15, t),
        rotateY: lerp(5, 16, t),
        rotateX: 0,
        opacity: lerp(0.88, 0.94, smoothstep(0, 0.18, p)) * fade,
      }
    }
    case 'upper-right': {
      const t = easeOutCubic(smoothstep(0, 0.86, p))
      const fade = 1 - smoothstep(0.4, 0.84, p)
      return {
        x: vw * 0.1 * t,
        y: -vh * 0.2 * t,
        scale: lerp(0.98, 1.26, t),
        rotateZ: lerp(6, 17, t),
        rotateY: lerp(-7, -19, t),
        rotateX: 0,
        opacity: lerp(0.84, 0.94, smoothstep(0, 0.22, p)) * fade,
      }
    }
    case 'mid-back': {
      const t = easeInOutCubic(smoothstep(0, 0.92, p))
      const fade = 1 - smoothstep(0.5, 0.92, p)
      return {
        x: vw * 0.065 * t,
        y: -vh * 0.12 * t,
        scale: lerp(0.96, 1.15, t),
        rotateZ: lerp(9, 18, t),
        rotateY: lerp(-9, -2, t),
        rotateX: 0,
        opacity: lerp(0.58, 0.78, smoothstep(0, 0.3, p)) * fade,
      }
    }
    case 'deep-horizon': {
      const t = easeInOutCubic(smoothstep(0, 0.96, p))
      const fade = 1 - smoothstep(0.54, 0.95, p)
      return {
        x: -vw * 0.045 * t,
        y: -vh * 0.07 * t,
        scale: lerp(0.94, 1.1, t),
        rotateZ: lerp(-7, -1, t),
        rotateY: lerp(7, 1, t),
        rotateX: 0,
        opacity: lerp(0.42, 0.64, smoothstep(0, 0.34, p)) * fade,
      }
    }
  }
}

interface HeroFilmStageProps {
  dil?: Dil
  heroSection?: ReactNode
  marquee?: ReactNode
}

/**
 * Hero Film Stage — Yapışkan (sticky) 3 perdelik film açılışı ve ataletli çok katmanlı
 * vibe-cards kamera motoru.
 *
 * Sıfır reflow + sıfır React re-render: boyutlar resize/observer ile önbelleğe alınır;
 * scroll & pointer hedef değerleri `requestAnimationFrame` içinde yalnızca GPU katmanları
 * (`transform` ve `opacity`) üzerine yazılır ve hareketsizken döngü kendini durdurur.
 */
export function HeroFilmStage({ dil = 'tr', heroSection, marquee }: HeroFilmStageProps) {
  const runwayRef = useRef<HTMLDivElement>(null)
  const layerRefs = useRef<Array<HTMLDivElement | null>>([])
  const sheenRefs = useRef<Array<HTMLDivElement | null>>([])
  const glowRef = useRef<HTMLDivElement>(null)
  const leftWashRef = useRef<HTMLDivElement>(null)
  const copyLayerRef = useRef<HTMLDivElement>(null)
  const cueRef = useRef<HTMLDivElement>(null)
  const progressLineRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const runway = runwayRef.current
    if (!runway) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const scrollLambda = finePointer ? 11.5 : 16.0

    let cachedVw = window.innerWidth
    let cachedVh = window.innerHeight
    let cachedMode: ViewportMode =
      cachedVw <= 640 ? 'mobile' : cachedVw <= 1080 ? 'tablet' : 'desktop'
    let cachedRunwayTop = 0
    let cachedTravel = 1
    let isStageVisible = true

    const measureMetrics = () => {
      cachedVw = window.innerWidth
      cachedVh = window.innerHeight
      cachedMode = cachedVw <= 640 ? 'mobile' : cachedVw <= 1080 ? 'tablet' : 'desktop'
      const rect = runway.getBoundingClientRect()
      cachedRunwayTop = rect.top + window.scrollY
      const travel = runway.offsetHeight - cachedVh
      cachedTravel = travel > 8 ? travel : Math.max(rect.height, cachedVh * 0.9, 1)
    }

    const measureScrollTarget = (): number => {
      return clamp((window.scrollY - cachedRunwayTop) / cachedTravel, 0, 1)
    }

    let targetP = 0
    let smoothP = 0
    let targetPtrX = 0
    let targetPtrY = 0
    let smoothPtrX = 0
    let smoothPtrY = 0
    let rafId = 0
    let lastNow = performance.now()
    let copyPointerDisabled = false

    const applyScene = (p: number, vel: number, ptrX: number, ptrY: number) => {
      const vw = cachedVw
      const vh = cachedVh
      const mode = cachedMode
      const isMobile = mode === 'mobile'
      const activeP = reducedMotion ? 0 : p
      const ptrFade = finePointer && !reducedMotion ? 1 - smoothstep(0.05, 0.72, activeP) : 0
      const sheenShift = lerp(-28, 28, activeP)

      for (let i = 0; i < HERO_VIBE_LAYERS.length; i++) {
        const el = layerRefs.current[i]
        const cfg = HERO_VIBE_LAYERS[i]
        if (!el || !cfg) continue

        const pose = computeLayerPose(cfg.id, activeP, vw, vh, mode)
        const camX = ptrX * 14 * cfg.depth * ptrFade
        const camY = ptrY * 10 * cfg.depth * ptrFade
        const camRotY = ptrX * 3.5 * cfg.depth * ptrFade
        const camRotX = -ptrY * 3.0 * cfg.depth * ptrFade + vel * cfg.velPitchDeg

        const x = pose.x + camX
        const y = pose.y + camY
        const rotY = pose.rotateY + camRotY
        const rotX = pose.rotateX + camRotX

        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${pose.scale.toFixed(4)}) rotate(${pose.rotateZ.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg)`
        el.style.opacity = clamp(pose.opacity, 0, 1).toFixed(3)

        const sheenEl = sheenRefs.current[i]
        if (sheenEl) {
          sheenEl.style.transform = `translate3d(${(sheenShift + ptrX * 8 * ptrFade).toFixed(1)}%, 0, 0)`
        }
      }

      if (glowRef.current) {
        const t1 = easeInOutCubic(smoothstep(0, 0.56, activeP))
        const t2 = smoothstep(0.56, 1.0, activeP)
        const glowX = isMobile ? 0 : -vw * 0.08 * t1
        const glowScale = lerp(1, 1.22, t1)
        const glowOpacity = lerp(0.92, 1.0, t1) * lerp(1, 0.28, t2)
        glowRef.current.style.transform = `translate3d(${glowX.toFixed(1)}px, ${(-28 * activeP).toFixed(1)}px, 0) scale(${glowScale.toFixed(4)})`
        glowRef.current.style.opacity = glowOpacity.toFixed(3)
      }

      if (leftWashRef.current) {
        const relax = smoothstep(0.08, 0.52, activeP)
        const finalDim = smoothstep(0.68, 1.0, activeP)
        const washOpacity = lerp(1, 0.28, relax) + 0.45 * finalDim
        leftWashRef.current.style.opacity = clamp(washOpacity, 0.25, 1).toFixed(3)
      }

      if (copyLayerRef.current) {
        const tCopy = isMobile
          ? smoothstep(0.02, 0.44, activeP)
          : smoothstep(0.03, 0.52, activeP)
        copyLayerRef.current.style.transform = `translate3d(0, ${(-44 * tCopy).toFixed(1)}px, 0) scale(${(1 - 0.065 * tCopy).toFixed(4)})`
        copyLayerRef.current.style.opacity = Math.max(0, 1 - tCopy).toFixed(3)
        const shouldDisable = tCopy > 0.85
        if (shouldDisable !== copyPointerDisabled) {
          copyPointerDisabled = shouldDisable
          copyLayerRef.current.style.pointerEvents = shouldDisable ? 'none' : ''
        }
      }

      if (cueRef.current) {
        const tCue = 1 - smoothstep(0.01, 0.14, activeP)
        cueRef.current.style.opacity = tCue.toFixed(3)
        cueRef.current.style.transform = `translate3d(-50%, ${(10 * (1 - tCue)).toFixed(1)}px, 0)`
      }

      if (progressLineRef.current) {
        const lineOpacity =
          smoothstep(0.01, 0.08, activeP) * (1 - smoothstep(0.92, 1.0, activeP))
        progressLineRef.current.style.transform = `scaleX(${activeP.toFixed(4)})`
        progressLineRef.current.style.opacity = lineOpacity.toFixed(3)
      }
    }

    measureMetrics()
    targetP = measureScrollTarget()
    smoothP = targetP
    applyScene(smoothP, 0, 0, 0)

    if (reducedMotion) return

    const tick = (now: number) => {
      rafId = 0
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000))
      lastNow = now

      targetP = measureScrollTarget()
      const scrollAlpha = 1 - Math.exp(-scrollLambda * dt)
      smoothP += (targetP - smoothP) * scrollAlpha

      const ptrAlpha = 1 - Math.exp(-6.5 * dt)
      smoothPtrX += (targetPtrX - smoothPtrX) * ptrAlpha
      smoothPtrY += (targetPtrY - smoothPtrY) * ptrAlpha

      const vel = clamp((targetP - smoothP) * 5.5, -1, 1)
      applyScene(smoothP, vel, smoothPtrX, smoothPtrY)

      const scrollSettled = Math.abs(targetP - smoothP) < 0.0003
      const ptrSettled =
        Math.abs(targetPtrX - smoothPtrX) < 0.0005 &&
        Math.abs(targetPtrY - smoothPtrY) < 0.0005

      if (!scrollSettled || !ptrSettled) {
        rafId = window.requestAnimationFrame(tick)
      } else if (smoothP !== targetP || smoothPtrX !== targetPtrX || smoothPtrY !== targetPtrY) {
        smoothP = targetP
        smoothPtrX = targetPtrX
        smoothPtrY = targetPtrY
        applyScene(smoothP, 0, smoothPtrX, smoothPtrY)
      }
    }

    const wakeLoop = () => {
      if (rafId === 0) {
        lastNow = performance.now()
        rafId = window.requestAnimationFrame(tick)
      }
    }

    const onScroll = () => {
      const nextTarget = measureScrollTarget()
      if (!isStageVisible && nextTarget === targetP) return
      targetP = nextTarget
      wakeLoop()
    }

    const onResize = () => {
      measureMetrics()
      targetP = measureScrollTarget()
      wakeLoop()
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!finePointer || !isStageVisible) return
      const vw = Math.max(cachedVw, 1)
      const vh = Math.max(cachedVh, 1)
      targetPtrX = clamp((e.clientX / vw - 0.5) * 2, -1, 1)
      targetPtrY = clamp((e.clientY / vh - 0.5) * 2, -1, 1)
      wakeLoop()
    }

    const onPointerLeave = () => {
      targetPtrX = 0
      targetPtrY = 0
      wakeLoop()
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        isStageVisible = Boolean(entry?.isIntersecting)
        if (isStageVisible) {
          targetP = measureScrollTarget()
          wakeLoop()
        }
      },
      { rootMargin: '120px 0px' },
    )
    io.observe(runway)

    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        measureMetrics()
        targetP = measureScrollTarget()
        wakeLoop()
      })
      ro.observe(runway)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize, { passive: true })
    if (finePointer) {
      window.addEventListener('pointermove', onPointerMove, { passive: true })
      document.documentElement.addEventListener('mouseleave', onPointerLeave, { passive: true })
    }

    return () => {
      io.disconnect()
      ro?.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      if (finePointer) {
        window.removeEventListener('pointermove', onPointerMove)
        document.documentElement.removeEventListener('mouseleave', onPointerLeave)
      }
      if (rafId !== 0) window.cancelAnimationFrame(rafId)
    }
  }, [])

  const scrollLabel = dil === 'tr' ? 'KAYDIR' : 'SCROLL'

  return (
    <div ref={runwayRef} className={marketingStyles.heroRunway}>
      <div className={marketingStyles.heroViewport}>
        <div className={styles.imageStageWrap} aria-hidden>
          {/* Derin koyu sinematik atmosfer ve yumuşak mor ışık halesi */}
          <div ref={glowRef} className={styles.ambientAtmosphere} />

          {/* Çok katmanlı 3D perspektifli vibe-cards galeri sahnesi */}
          <div className={styles.vibeField}>
            {HERO_VIBE_LAYERS.map((layer, index) => (
              <div
                key={layer.id}
                ref={(el) => {
                  layerRefs.current[index] = el
                }}
                className={`${styles.vibeLayer} ${layer.className}`}
              >
                <div
                  className={styles.vibeIntro}
                  style={{ animationDelay: `${layer.introDelayMs}ms` }}
                >
                  <div className={styles.vibeFrame}>
                    <Image
                      src={layer.src}
                      alt=""
                      fill
                      priority={layer.priority}
                      loading={layer.priority ? undefined : 'eager'}
                      decoding="async"
                      quality={layer.priority ? 88 : 74}
                      sizes={layer.sizes}
                      className={styles.vibeImg}
                      draggable={false}
                    />
                    <div
                      ref={(el) => {
                        sheenRefs.current[index] = el
                      }}
                      className={styles.vibeSheen}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Üst/alt çerçeve vinyeti + metin bölgesi koruma maskesi */}
          <div className={styles.vignetteOverlay} />
          <div ref={leftWashRef} className={styles.vignetteLeftWash} />
        </div>

        {/* Ön plan tipografi & CTA katmanı — scroll ilerledikçe sahneyi odak karta bırakır */}
        {heroSection && (
          <div ref={copyLayerRef} className={styles.heroCopyLayer}>
            {heroSection}
          </div>
        )}

        {/* Minimal sinematik kaydırma işareti (ilk ekranda belirir, scroll ile kaybolur) */}
        <div ref={cueRef} className={styles.scrollCue} aria-hidden>
          <span className={styles.scrollCueTrack}>
            <span className={styles.scrollCuePulse} />
          </span>
          <span className={styles.scrollCueText}>{scrollLabel}</span>
        </div>

        {/* Alt IdentityMarquee şeridi ve ince sinema sahnesi ilerleme çizgisi */}
        {marquee && (
          <div className={styles.marqueeDock}>
            <div ref={progressLineRef} className={styles.filmProgressLine} aria-hidden />
            {marquee}
          </div>
        )}
      </div>
    </div>
  )
}

/** Geriye dönük uyumluluk — doğrudan sahne arkaplanı gerektiren yerler için. */
export function HeroAmbientImage() {
  return <HeroFilmStage />
}
