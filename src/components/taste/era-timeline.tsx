'use client'

import { useRef, useEffect } from 'react'
import type { EraShift } from '@/lib/analytics/identity'
import styles from './era-timeline.module.css'

const GENRE_COLORS: Record<string, string> = {
  'Jazz': '#D1B28F', 'Blues': '#CC3333', 'Metal': '#9EB3C7',
  'Folk': '#C8956C', 'Alternative': '#888888', 'Classical': '#8B0000',
  'Pop': '#FF69B4', 'Latin': '#E8883A', 'Hip-Hop': '#8888BB',
  'Electronic': '#00AADD', 'R&B': '#CC6688', 'Arabesque': '#FFAA00',
  'Country': '#FFBF00', 'Rock': '#CC2222', 'Indie': '#7788AA',
  'Soul': '#FF8C44', 'Türkçe Pop': '#AA33DD', 'Turkish Music': '#CC8800',
}

function getGenreColor(genre: string | null): string {
  if (!genre) return 'var(--color-accent)'
  const key = Object.keys(GENRE_COLORS).find(
    (k) => genre.toLowerCase().includes(k.toLowerCase()) || k.toLowerCase().includes(genre.toLowerCase())
  )
  return key ? GENRE_COLORS[key]! : 'var(--color-accent)'
}

interface EraTimelineProps {
  data: EraShift
}

const BASE_SPEED = 0.4

function ArtistCarousel({ years }: { years: EraShift['years'] }) {
  const trackRef = useRef<HTMLDivElement>(null)
  const posRef = useRef(0)
  const rafRef = useRef<number | null>(null)
  const dragRef = useRef({ active: false, startX: 0, startPos: 0, velocity: 0, lastX: 0, lastTime: 0 })
  const manualSpeedRef = useRef(0)
  const decayRef = useRef<number | null>(null)
  const cardCount = years.length
  // animateRef — öz-referans döngüsünü ESLint kuralından korur
  const animateRef = useRef<() => void>(() => undefined)
  const decayVelocityRef = useRef<() => void>(() => undefined)

  useEffect(() => {
    const getOneSetWidth = () => {
      const track = trackRef.current
      if (!track) return 0
      const firstSet = track.querySelectorAll('[data-card]')
      if (firstSet.length < cardCount) return 0
      let w = 0
      for (let i = 0; i < cardCount; i++) {
        const el = firstSet[i] as HTMLElement
        w += el.offsetWidth + 16
      }
      return w
    }

    animateRef.current = () => {
      const track = trackRef.current
      if (!track) return

      const oneSetWidth = getOneSetWidth()
      if (oneSetWidth === 0) {
        rafRef.current = requestAnimationFrame(animateRef.current)
        return
      }

      if (!dragRef.current.active) {
        posRef.current -= BASE_SPEED + manualSpeedRef.current
      }

      if (posRef.current <= -oneSetWidth) posRef.current += oneSetWidth
      if (posRef.current > 0) posRef.current -= oneSetWidth

      track.style.transform = `translateX(${posRef.current}px)`
      rafRef.current = requestAnimationFrame(animateRef.current)
    }

    decayVelocityRef.current = () => {
      if (Math.abs(manualSpeedRef.current) < 0.01) {
        manualSpeedRef.current = 0
        return
      }
      manualSpeedRef.current *= 0.94
      decayRef.current = requestAnimationFrame(decayVelocityRef.current)
    }

    const onMouseMove = (e: MouseEvent) => {
      if (!dragRef.current.active) return
      const now = Date.now()
      const dt = now - dragRef.current.lastTime
      if (dt > 0) {
        dragRef.current.velocity = (e.clientX - dragRef.current.lastX) / dt * 8
      }
      dragRef.current.lastX = e.clientX
      dragRef.current.lastTime = now
      posRef.current = dragRef.current.startPos + (e.clientX - dragRef.current.startX)
    }

    const onMouseUp = () => {
      if (!dragRef.current.active) return
      dragRef.current.active = false
      manualSpeedRef.current = -dragRef.current.velocity * 0.12
      decayRef.current = requestAnimationFrame(decayVelocityRef.current)
    }

    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
    rafRef.current = requestAnimationFrame(animateRef.current)

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      if (decayRef.current) cancelAnimationFrame(decayRef.current)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
    }
  }, [cardCount])

  const onMouseDown = (e: React.MouseEvent) => {
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startPos: posRef.current,
      velocity: 0,
      lastX: e.clientX,
      lastTime: Date.now(),
    }
    if (decayRef.current) cancelAnimationFrame(decayRef.current)
    manualSpeedRef.current = 0
  }

  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0]!
    dragRef.current = {
      active: true,
      startX: t.clientX,
      startPos: posRef.current,
      velocity: 0,
      lastX: t.clientX,
      lastTime: Date.now(),
    }
    if (decayRef.current) cancelAnimationFrame(decayRef.current)
    manualSpeedRef.current = 0
  }

  const onTouchMove = (e: React.TouchEvent) => {
    if (!dragRef.current.active) return
    const t = e.touches[0]!
    const now = Date.now()
    const dt = now - dragRef.current.lastTime
    if (dt > 0) {
      dragRef.current.velocity = (t.clientX - dragRef.current.lastX) / dt * 8
    }
    dragRef.current.lastX = t.clientX
    dragRef.current.lastTime = now
    posRef.current = dragRef.current.startPos + (t.clientX - dragRef.current.startX)
  }

  const onTouchEnd = () => {
    dragRef.current.active = false
    manualSpeedRef.current = -dragRef.current.velocity * 0.12
    decayRef.current = requestAnimationFrame(decayVelocityRef.current)
  }

  if (years.length === 0) return null

  const cards = [...years, ...years, ...years]

  return (
    <div
      className={styles.carouselViewport}
      onMouseDown={onMouseDown}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      role="region"
      aria-label="Yıllara göre en iyi sanatçılar"
    >
      <div className={styles.carouselTrack} ref={trackRef}>
        {cards.map(({ year, top_artist, top_genre }, i) => {
          const color = getGenreColor(top_genre)
          return (
            <div
              key={`${year}-${i}`}
              data-card
              className={styles.artistCard}
              style={{ '--card-color': color } as React.CSSProperties}
              aria-label={`${year}: ${top_artist}${top_genre ? ` · ${top_genre}` : ''}`}
            >
              <div className={styles.artistCardGlow} aria-hidden />
              <div className={styles.artistCardInner}>
                <span className={styles.artistYear}>{year}</span>
                <p className={styles.artistName}>{top_artist}</p>
                {top_genre && (
                  <span className={styles.artistGenre}>{top_genre}</span>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function GenreEvolution({ years }: { years: EraShift['years'] }) {
  const transitions: { genre: string; color: string }[] = []
  for (const { top_genre } of years) {
    if (!top_genre) continue
    const last = transitions[transitions.length - 1]
    if (!last || last.genre !== top_genre) {
      transitions.push({ genre: top_genre, color: getGenreColor(top_genre) })
    }
  }

  if (transitions.length < 2) return null

  return (
    <div className={styles.genreGrid} aria-label="Favori tür değişimi">
      {transitions.map(({ genre, color }, i) => (
        <div key={`${genre}-${i}`} className={styles.genreItem}>
          <div
            className={styles.genreCard}
            style={{ '--genre-color': color } as React.CSSProperties}
          >
            <div className={styles.genreCardBorder} aria-hidden />
            <span className={styles.genreLabel}>{genre}</span>
          </div>
          {i < transitions.length - 1 && (
            <div className={styles.genreArrow} aria-hidden>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

export function EraTimeline({ data }: EraTimelineProps) {
  return (
    <section className={styles.section} aria-label="Dönemsel evrim">
      <span className={styles.eyebrow}>Dönemsel Evrim</span>

      {data.available && data.years.length > 0 ? (
        <>
          <ArtistCarousel years={data.years} />
          <GenreEvolution years={data.years} />
        </>
      ) : (
        <p className={styles.empty}>
          Export yüklediğinde dinleme dönemlerin burada görünecek.
        </p>
      )}
    </section>
  )
}
