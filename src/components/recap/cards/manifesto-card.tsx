'use client'

import { animate, motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import styles from './manifesto-card.module.css'

/**
 * Kart 2 — "The Manifesto Poster" (H-FAZ 1, 2026-08-06).
 *
 * Efendim kararı: tek kahraman — dakika ortada büyük; şarkı · sanatçı · tür
 * uydu şeridi; dipnotlar altta. Zikzak kaldırıldı.
 */
export interface ManifestoData {
  minutes: number
  tracks: number
  artists: number
  dominant_genre: string | null
  car_hours?: number
  car_sessions?: number
  genre_count?: number
  new_artists?: number
}

const nf = new Intl.NumberFormat('tr-TR')

function AnimatedMinutes({ value, reduced }: { value: number; reduced: boolean }) {
  if (reduced) {
    return (
      <span className={styles.heroValue} style={{ fontVariantNumeric: 'tabular-nums' }}>
        {nf.format(value)}
      </span>
    )
  }

  return <AnimatedMinutesCounter value={value} />
}

function AnimatedMinutesCounter({ value }: { value: number }) {
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    const controls = animate(0, value, {
      type: 'spring',
      stiffness: 380,
      damping: 34,
      onUpdate: (v) => setDisplay(Math.round(v)),
    })
    return () => controls.stop()
  }, [value])

  return (
    <span className={styles.heroValue} style={{ fontVariantNumeric: 'tabular-nums' }}>
      {nf.format(display)}
    </span>
  )
}

function buildSatelliteLine(data: ManifestoData): string {
  const parts = [
    `${nf.format(data.tracks)} şarkı`,
    `${nf.format(data.artists)} sanatçı`,
  ]
  if (data.dominant_genre) {
    parts.push(data.dominant_genre.toLocaleLowerCase('tr-TR'))
  }
  return parts.join(' · ')
}

export function ManifestoCard({
  data,
  periodLabel,
}: {
  data: ManifestoData
  periodLabel?: string
}) {
  const reduced = useReducedMotion() ?? false
  const eyebrow = periodLabel?.toLocaleUpperCase('tr-TR')
  const satellite = buildSatelliteLine(data)
  const footnoteBaseDelay = 0.2

  return (
    <div className={styles.frame}>
      <div className={styles.glow} />
      <div className={styles.content}>
        <div className={styles.poster}>
          {eyebrow ? <p className={styles.eyebrow}>{eyebrow}</p> : null}

          <div className={styles.hero}>
            <AnimatedMinutes value={data.minutes} reduced={reduced} />
            <span className={styles.heroUnit}>DAKİKA</span>
          </div>

          <motion.p
            className={styles.satellite}
            initial={reduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              reduced
                ? { duration: 0 }
                : { type: 'spring', stiffness: 380, damping: 34, delay: footnoteBaseDelay }
            }
          >
            {satellite}
          </motion.p>
        </div>

        <div className={styles.footnotes}>
          {data.car_sessions ? (
            <motion.p
              className={styles.footnote}
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={reduced ? { duration: 0 } : { delay: footnoteBaseDelay + 0.05 }}
            >
              Bunun {nf.format(Math.round(data.car_hours ?? 0))} saatini arabada dinledin.
            </motion.p>
          ) : null}

          {data.genre_count ? (
            <motion.p
              className={styles.footnote}
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={reduced ? { duration: 0 } : { delay: footnoteBaseDelay + 0.1 }}
            >
              {nf.format(data.genre_count)} farklı tür arasında dolaştın.
            </motion.p>
          ) : null}

          {data.new_artists ? (
            <motion.p
              className={styles.footnote}
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={reduced ? { duration: 0 } : { delay: footnoteBaseDelay + 0.15 }}
            >
              {nf.format(data.new_artists)} sanatçıyla ilk kez tanıştın.
            </motion.p>
          ) : null}
        </div>
      </div>
    </div>
  )
}
