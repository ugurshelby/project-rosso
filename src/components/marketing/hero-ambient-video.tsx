'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import Image from 'next/image'
import styles from './hero-ambient-video.module.css'

export interface HeroVideoItem {
  id: string
  title: string
  subtitle: string
  src: string
  poster: string
}

/**
 * Videolar Vercel Blob'da (`rosso-medya`, fra1, public), repoda DEĞİL.
 *
 * Gerekçe (2026-09-21 kararı): beş mp4 toplam 36 MB. Git'e girse geçmişten bir
 * daha silinemez ve her klonlama o boyutu indirir — oysa bunlar kodun parçası
 * değil, yayın malzemesi. Blob'da hem CDN'den servis ediliyorlar hem de
 * değiştirmek için deploy gerekmiyor.
 *
 * Yeni video eklemek / değiştirmek:
 *   npx vercel blob put <dosya> --pathname hero/<ad>.mp4 --access public \
 *     --allow-overwrite true
 * (klasörün `vercel link` ile project-rosso'ya bağlı olması yeterli; token
 * proje env'inden gelir, elle taşınmaz.)
 *
 * `poster` alanları hâlâ `public/` altında — onlar KB mertebesinde webp ve
 * `next/image` optimizasyonundan geçiyorlar, Blob'a taşımanın faydası yok.
 */
const BLOB_TEMEL = 'https://tgbdm8gdymgpfocd.public.blob.vercel-storage.com/hero'

export const HERO_VIDEOS: HeroVideoItem[] = [
  {
    id: 'marble-staircase',
    title: 'Mermer Basamaklar',
    subtitle: 'Keşfin yükselişi',
    src: `${BLOB_TEMEL}/marble-staircase.mp4`,
    poster: '/vibe-cards/cloud-spiral-staircase.webp',
  },
  {
    id: 'ice-crystal',
    title: 'Buz Kristali',
    subtitle: 'Saf akorlar',
    src: `${BLOB_TEMEL}/ice-crystal.mp4`,
    poster: '/vibe-cards/light-chaser.webp',
  },
  {
    id: 'vibrant-path',
    title: 'Çiçek Yolu',
    subtitle: 'Ruh hâli yolculuğu',
    src: `${BLOB_TEMEL}/vibrant-path.mp4`,
    poster: '/vibe-cards/pastel-valley-river-blossoms.webp',
  },
  {
    id: 'vintage-computer',
    title: 'Analog Bellek',
    subtitle: 'Zamanın arşivi',
    src: `${BLOB_TEMEL}/vintage-computer.mp4`,
    poster: '/vibe-cards/analog-collector.webp',
  },
  {
    id: 'turquoise-waves',
    title: 'Turkuaz Kıyı',
    subtitle: 'Melankolik dinginlik',
    src: `${BLOB_TEMEL}/turquoise-waves.mp4`,
    poster: '/vibe-cards/twilight-terraced-hills-monolith.webp',
  },
]

export function HeroAmbientVideo() {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [activeSlot, setActiveSlot] = useState<'A' | 'B'>('A')
  const [reducedMotion, setReducedMotion] = useState(false)

  // Slot states
  const [slotASrc, setSlotASrc] = useState(HERO_VIDEOS[0].src)
  const [slotBSrc, setSlotBSrc] = useState(HERO_VIDEOS[1].src)

  const videoARef = useRef<HTMLVideoElement | null>(null)
  const videoBRef = useRef<HTMLVideoElement | null>(null)
  const transitionTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const transitioningLockRef = useRef(false)

  // Check prefers-reduced-motion
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mq.matches)
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  // Advance to next video with smooth crossfade
  const transitionToNext = useCallback((targetIdx?: number) => {
    if (transitioningLockRef.current) return
    transitioningLockRef.current = true

    const nextIdx = targetIdx !== undefined 
      ? targetIdx 
      : (currentIndex + 1) % HERO_VIDEOS.length

    if (activeSlot === 'A') {
      // Slot B will become active
      setSlotBSrc(HERO_VIDEOS[nextIdx].src)
      const vidB = videoBRef.current
      if (vidB) {
        vidB.currentTime = 0
        const playPromise = vidB.play()
        if (playPromise !== undefined) {
          playPromise.catch(() => {
            // Handled
          })
        }
      }

      transitionTimeoutRef.current = setTimeout(() => {
        setActiveSlot('B')
        setCurrentIndex(nextIdx)
        transitioningLockRef.current = false
        // Prepare next video for slot A
        const prepIdx = (nextIdx + 1) % HERO_VIDEOS.length
        setSlotASrc(HERO_VIDEOS[prepIdx].src)
      }, 1000)
    } else {
      // Slot A will become active
      setSlotASrc(HERO_VIDEOS[nextIdx].src)
      const vidA = videoARef.current
      if (vidA) {
        vidA.currentTime = 0
        const playPromise = vidA.play()
        if (playPromise !== undefined) {
          playPromise.catch(() => {})
        }
      }

      transitionTimeoutRef.current = setTimeout(() => {
        setActiveSlot('A')
        setCurrentIndex(nextIdx)
        transitioningLockRef.current = false
        // Prepare next video for slot B
        const prepIdx = (nextIdx + 1) % HERO_VIDEOS.length
        setSlotBSrc(HERO_VIDEOS[prepIdx].src)
      }, 1000)
    }
  }, [activeSlot, currentIndex])

  // Monitor active video playback progress for crossfade trigger
  const handleTimeUpdate = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const video = e.currentTarget
    if (Number.isNaN(video.duration) || video.duration <= 0) return

    // Trigger crossfade 0.9s before video ends
    if (video.duration - video.currentTime <= 0.9 && !transitioningLockRef.current) {
      transitionToNext()
    }
  }

  const handleEnded = () => {
    if (!transitioningLockRef.current) {
      transitionToNext()
    }
  }

  // Handle direct indicator click
  const handleSelectVideo = (index: number) => {
    if (index === currentIndex || transitioningLockRef.current) return
    transitionToNext(index)
  }

  useEffect(() => {
    return () => {
      if (transitionTimeoutRef.current) {
        clearTimeout(transitionTimeoutRef.current)
      }
    }
  }, [])

  const currentVideo = HERO_VIDEOS[currentIndex]

  return (
    <div className={styles.videoStageWrap} aria-label="Sinematik atmosfer vitrini">
      <div className={styles.videoStage}>
        {/* If reduced motion is requested, render static high-res art */}
        {reducedMotion ? (
          <div className={styles.reducedMotionFrame}>
            <Image
              src={currentVideo.poster}
              alt={currentVideo.title}
              fill
              className={styles.staticPoster}
              priority
            />
          </div>
        ) : (
          <>
            {/* Slot A */}
            <video
              ref={videoARef}
              src={slotASrc}
              className={`${styles.videoElement} ${activeSlot === 'A' ? styles.videoVisible : styles.videoHidden}`}
              autoPlay
              muted
              playsInline
              onTimeUpdate={activeSlot === 'A' ? handleTimeUpdate : undefined}
              onEnded={activeSlot === 'A' ? handleEnded : undefined}
            />

            {/* Slot B */}
            <video
              ref={videoBRef}
              src={slotBSrc}
              className={`${styles.videoElement} ${activeSlot === 'B' ? styles.videoVisible : styles.videoHidden}`}
              muted
              playsInline
              onTimeUpdate={activeSlot === 'B' ? handleTimeUpdate : undefined}
              onEnded={activeSlot === 'B' ? handleEnded : undefined}
            />
          </>
        )}

        {/* Cinematic Scrim & Edge Vignette — subtle darkening for dark mode & high contrast */}
        <div className={styles.videoScrim} aria-hidden />
      </div>
    </div>
  )
}
