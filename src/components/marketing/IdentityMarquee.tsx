'use client'

import { useEffect, useRef, useState } from 'react'
import styles from '@/app/(marketing)/marketing.module.css'

// Bu kelimeler rosso-recap-module.md §4'teki "Persona Motoru & Karakterizasyon
// Matrisi" tablosundan geliyor — jenerik bir "features" şeridi değil, Rosso'nun
// persona motorunun gerçek çıktıları. Yeni sinyal kombinasyonu eklendikçe (§4
// tablosu genişledikçe) buraya da eklenmeli; tek doğru kaynak §4'tür.
const IDENTITY_WORDS = [
  'Night owl',
  'Dawn listener',
  'Early discoverer',
  'Loyal curator',
  'Gezgin Dinleyici',
  'Sleepless indie month',
  'Surprise mix',
  'Focused listener',
  'Eklektik Ruh',
  'Archive keeper',
  'In discovery mode',
] as const

// İki kopya art arda — CSS animasyonu -50% kaydığında dikişsiz döngüye giriyor.
const LOOP = [...IDENTITY_WORDS, ...IDENTITY_WORDS]

const MARQUEE_TONES = ['rose', 'violet', 'wine', 'silver'] as const

export function IdentityMarquee() {
  const wrapRef = useRef<HTMLDivElement>(null)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      ([entry]) => setPaused(!entry?.isIntersecting),
      { threshold: 0.05, rootMargin: '40px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={wrapRef} className={styles.marqueeWrap}>
      <span className="sr-only">
        Rosso&apos;nun gösterdiği dinleme profili örnekleri:{' '}
        {IDENTITY_WORDS.join(', ')}.
      </span>
      <div
        className={`${styles.marqueeTrack} ${paused ? styles.marqueeTrackPaused : ''}`}
        aria-hidden="true"
      >
        {LOOP.map((word, i) => {
          const tone = MARQUEE_TONES[i % MARQUEE_TONES.length]
          return (
            <span
              key={`${word}-${i}`}
              className={`${styles.marqueeItem} ${styles[`marqueeTone${tone}`]}`}
            >
              {word}
              <span className={styles.marqueeDot} aria-hidden />
            </span>
          )
        })}
      </div>
    </div>
  )
}
