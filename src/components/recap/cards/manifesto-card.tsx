'use client'

import { animate, motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import styles from './manifesto-card.module.css'

/**
 * Kart 2 — Sinematik manifesto poster (H-FAZ 1 rev 2).
 * Tek kahraman dakika; uydu hücreleri; katmanlı ışık ve editorial ritim.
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
  /**
   * A13.8 — dinleme yaşı. Alan **yoksa satır basılmaz** (doğum tarihi yok ya
   * da release_year kapsaması yetersiz). Uydurma yaş göstermek yasak.
   */
  listening_age?: number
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

export function ManifestoCard({
  data,
  periodLabel,
}: {
  data: ManifestoData
  periodLabel?: string
}) {
  const reduced = useReducedMotion() ?? false
  const eyebrow = periodLabel?.toLocaleUpperCase('tr-TR')
  const stagger = reduced ? 0 : 0.08

  return (
    <div className={styles.frame}>
      <div className={styles.atmosphere} aria-hidden />
      <div className={styles.beam} aria-hidden />
      <div className={styles.grain} aria-hidden />

      <div className={styles.content}>
        <div className={styles.poster}>
          {eyebrow ? (
            <motion.div
              className={styles.eyebrowRow}
              initial={reduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reduced ? { duration: 0 } : { duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              <span className={styles.eyebrowRule} />
              <p className={styles.eyebrow}>{eyebrow}</p>
              <span className={styles.eyebrowRule} />
            </motion.div>
          ) : null}

          <div className={styles.heroStack}>
            <div className={styles.heroHalo} aria-hidden />
            <div className={styles.hero}>
              <AnimatedMinutes value={data.minutes} reduced={reduced} />
              <span className={styles.heroUnit}>dakika</span>
            </div>
            <div className={styles.heroHorizon} aria-hidden />
          </div>

          <motion.div
            className={styles.satelliteStrip}
            initial={reduced ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              reduced
                ? { duration: 0 }
                : { duration: 0.5, delay: stagger, ease: [0.16, 1, 0.3, 1] }
            }
          >
            <div className={styles.satelliteCell}>
              <span className={styles.satelliteValue}>{nf.format(data.tracks)}</span>
              <span className={styles.satelliteLabel}>şarkı</span>
            </div>
            <span className={styles.satelliteDot} aria-hidden>·</span>
            <div className={styles.satelliteCell}>
              <span className={styles.satelliteValue}>{nf.format(data.artists)}</span>
              <span className={styles.satelliteLabel}>sanatçı</span>
            </div>
            {data.dominant_genre ? (
              <>
                <span className={styles.satelliteDot} aria-hidden>·</span>
                <div className={styles.satelliteCell}>
                  <span className={styles.satelliteValueGenre}>
                    {data.dominant_genre.toLocaleLowerCase('tr-TR')}
                  </span>
                  <span className={styles.satelliteLabel}>baskın tür</span>
                </div>
              </>
            ) : null}
          </motion.div>
        </div>

        {(data.car_sessions || data.genre_count || data.new_artists || data.listening_age) ? (
          <motion.div
            className={styles.footnotes}
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={reduced ? { duration: 0 } : { delay: stagger + 0.12, duration: 0.45 }}
          >
            {data.car_sessions ? (
              <p className={styles.footnote}>
                Bunun {nf.format(Math.round(data.car_hours ?? 0))} saatini arabada dinledin.
              </p>
            ) : null}
            {data.genre_count ? (
              <p className={styles.footnote}>
                {nf.format(data.genre_count)} farklı tür arasında dolaştın.
              </p>
            ) : null}
            {data.new_artists ? (
              <p className={styles.footnote}>
                {nf.format(data.new_artists)} sanatçıyla ilk kez tanıştın.
              </p>
            ) : null}
            {/* A13.8 — sayı + ne demek olduğu. Algoritmik kişilik yorumu YOK
                (plan 00 açıkça böyle diyor). */}
            {data.listening_age ? (
              <p className={styles.footnote}>
                Müzik yaşın {nf.format(data.listening_age)} — bu şarkıları çıktıkları
                dönemde senin yaşındayken dinleyen biri bugün {nf.format(data.listening_age)}{' '}
                yaşında olurdu.
              </p>
            ) : null}
          </motion.div>
        ) : null}
      </div>
    </div>
  )
}
