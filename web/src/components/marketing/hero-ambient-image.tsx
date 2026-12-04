'use client'

import { useEffect, useRef } from 'react'
import Image from 'next/image'
import styles from './hero-ambient-image.module.css'

interface HeroVibeLayer {
  id: string
  src: string
  className: string
  priority?: boolean
  sizes: string
  /** Scroll ilerledikçe (0 → 1) piksel bazlı Y kayması (negatif = yukarı akar). */
  travelY: number
  /** Scroll ilerledikçe X kayması. */
  travelX: number
  /** Başlangıç ve bitiş ölçeği. */
  scaleFrom: number
  scaleTo: number
  /** Başlangıç ve bitiş rotasyonu (deg). */
  rotateFrom: number
  rotateTo: number
  /** Başlangıç ve bitiş opaklığı. */
  opacityFrom: number
  opacityTo: number
}

const HERO_VIBE_LAYERS: readonly HeroVibeLayer[] = [
  {
    id: 'deep-horizon',
    src: '/vibe-cards/twilight-terraced-hills-monolith.webp',
    className: styles.layerDeepHorizon,
    sizes: '(max-width: 768px) 44vw, 240px',
    travelY: -36,
    travelX: -14,
    scaleFrom: 0.94,
    scaleTo: 1.03,
    rotateFrom: -7,
    rotateTo: -3,
    opacityFrom: 0.42,
    opacityTo: 0.16,
  },
  {
    id: 'mid-back',
    src: '/vibe-cards/night-melancholist.webp',
    className: styles.layerMidBack,
    sizes: '(max-width: 768px) 48vw, 260px',
    travelY: -62,
    travelX: 22,
    scaleFrom: 0.96,
    scaleTo: 1.06,
    rotateFrom: 9,
    rotateTo: 14,
    opacityFrom: 0.56,
    opacityTo: 0.22,
  },
  {
    id: 'upper-right',
    src: '/vibe-cards/stormbearer.webp',
    className: styles.layerUpperRight,
    sizes: '(max-width: 768px) 52vw, 300px',
    travelY: -96,
    travelX: 34,
    scaleFrom: 0.98,
    scaleTo: 1.08,
    rotateFrom: 6,
    rotateTo: 11,
    opacityFrom: 0.84,
    opacityTo: 0.36,
  },
  {
    id: 'focal-center',
    src: '/vibe-cards/synthwave-romantic.webp',
    className: styles.layerFocal,
    priority: true,
    sizes: '(max-width: 768px) 66vw, 400px',
    travelY: -78,
    travelX: 10,
    scaleFrom: 1,
    scaleTo: 1.07,
    rotateFrom: -2.5,
    rotateTo: 1.5,
    opacityFrom: 0.98,
    opacityTo: 0.52,
  },
  {
    id: 'lower-front',
    src: '/vibe-cards/neon-drifter.webp',
    className: styles.layerLowerFront,
    sizes: '(max-width: 768px) 50vw, 270px',
    travelY: -128,
    travelX: -24,
    scaleFrom: 0.99,
    scaleTo: 1.1,
    rotateFrom: -6,
    rotateTo: -11,
    opacityFrom: 0.88,
    opacityTo: 0.34,
  },
] as const

function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t
}

/**
 * Hero Ambient Stage — Scroll ile eş zamanlı çoklu vibe-cards yolculuğu.
 *
 * Sıfır React re-render: scroll ilerlemesi (0 → 1) `requestAnimationFrame`
 * içinde doğrudan katman DOM düğümlerinin `transform` ve `opacity` özelliklerine
 * yazılır (GPU kompozitör, 60fps). `prefers-reduced-motion: reduce` altında
 * statik derinlik kompozisyonu korunur.
 */
export function HeroAmbientImage() {
  const stageRef = useRef<HTMLDivElement>(null)
  const layerRefs = useRef<Array<HTMLDivElement | null>>([])
  const glowRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const applyProgress = (p: number) => {
      const clamped = Math.max(0, Math.min(1, p))
      for (let i = 0; i < HERO_VIBE_LAYERS.length; i++) {
        const el = layerRefs.current[i]
        const cfg = HERO_VIBE_LAYERS[i]
        if (!el || !cfg) continue
        const t = reducedMotion ? 0 : clamped
        const y = cfg.travelY * t
        const x = cfg.travelX * t
        const sc = lerp(cfg.scaleFrom, cfg.scaleTo, t)
        const rot = lerp(cfg.rotateFrom, cfg.rotateTo, t)
        const op = lerp(cfg.opacityFrom, cfg.opacityTo, t)
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${sc.toFixed(4)}) rotate(${rot.toFixed(2)}deg)`
        el.style.opacity = op.toFixed(3)
      }

      if (glowRef.current) {
        const t = reducedMotion ? 0 : clamped
        glowRef.current.style.transform = `translate3d(0, ${(-40 * t).toFixed(1)}px, 0) scale(${(1 + 0.12 * t).toFixed(4)})`
        glowRef.current.style.opacity = (1 - 0.35 * t).toFixed(3)
      }
    }

    // İlk karede başlangıç kompozisyonunu yerleştir
    applyProgress(0)
    if (reducedMotion) return

    let rafId = 0
    const update = () => {
      rafId = 0
      const rect = stage.getBoundingClientRect()
      const height = Math.max(rect.height, window.innerHeight, 1)
      // Hero görünürden çıkarken 0 → 1 doğrusal scrub ilerlemesi
      const progress = -rect.top / (height * 0.92)
      applyProgress(progress)
    }

    const onScroll = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(update)
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    update()

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (rafId !== 0) window.cancelAnimationFrame(rafId)
    }
  }, [])

  return (
    <div ref={stageRef} className={styles.imageStageWrap} aria-hidden>
      {/* Derin koyu sinematik atmosfer ve yumuşak mor ışık halesi */}
      <div ref={glowRef} className={styles.ambientAtmosphere} />

      {/* Sağ yarıda derinlikli çoklu vibe-cards galeri katmanları */}
      <div className={styles.vibeField}>
        {HERO_VIBE_LAYERS.map((layer, index) => (
          <div
            key={layer.id}
            ref={(el) => {
              layerRefs.current[index] = el
            }}
            className={`${styles.vibeLayer} ${layer.className}`}
          >
            <div className={styles.vibeFrame}>
              <Image
                src={layer.src}
                alt=""
                fill
                priority={layer.priority}
                quality={layer.priority ? 88 : 74}
                sizes={layer.sizes}
                className={styles.vibeImg}
                draggable={false}
              />
              <div className={styles.vibeSheen} />
            </div>
          </div>
        ))}
      </div>

      {/* Okunabilirlik ve sinematik derinlik için kadife karartma maskesi */}
      <div className={styles.vignetteOverlay} />
    </div>
  )
}
