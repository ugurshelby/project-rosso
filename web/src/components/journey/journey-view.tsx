'use client'

import { useCallback, useEffect, useMemo, useRef } from 'react'
import Link from 'next/link'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { getJourneyYearColors, applyYearCharacter } from '@/lib/journey/palette'
import { yilSahnesi, yolculukUclari } from '@/lib/journey/yil-sahnesi'
import {
  doluYilMi,
  DOLU_YIL_EN_AZ_DINLEME,
  type EslikciYil,
  type JourneyEslikcileri,
} from '@/lib/journey/eslikciler'
import {
  getYearPalette,
  type JourneyCover,
  type JourneyYear,
  type YearPalette,
} from '@/lib/journey/types'
import type { VibeCardId } from '@/lib/vibe-cards/data'
import { useT } from '@/lib/i18n/provider'
import { TectonicSplit } from './tectonic-split'
import { JourneyHero } from './journey-hero'
import { JourneyCompanions } from './journey-companions'
import { YearRail } from './year-rail'
import { YearChapter } from './year-chapter'
import { JourneyFinale } from './journey-finale'
import './journey-optics.css'
import styles from './journey-view.module.css'

gsap.registerPlugin(ScrollTrigger, useGSAP)

interface JourneyViewProps {
  years: JourneyYear[]
  covers: Record<number, JourneyCover[]>
  /** Eşlikçiler paketi (0362). Yoksa yıllar kapaklardan kurulan sade eşlikçilerle çizilir. */
  eslikci: JourneyEslikcileri | null
  vibeCardId: VibeCardId
  userId: string
}

/** Paket yoksa yılın eşlikçilerini kapaklardan kur (ay akışı olmadan). */
function kapaktanEslikci(y: JourneyYear, covers: JourneyCover[]): EslikciYil {
  return {
    year: y.year,
    plays: y.playCount,
    minutes: y.totalMinutes,
    activeMonths: 12,
    topArtists: [],
    topAlbums: [],
    topTracks: covers.slice(0, 5).map((c) => ({
      trackId: c.trackId,
      title: c.title,
      artist: c.artist,
      imageUrl: c.imageUrl,
      plays: c.plays,
    })),
    months: [],
    yogunAy: null,
  }
}

/**
 * JourneyView — Müze Sergisi Scrollytelling & Fiziksel Cam Optikleri.
 *
 * Akış: JourneyHero → JourneyCompanions → her DOLU yıl için YearChapter
 * (gerektiğinde TectonicSplit) → JourneyFinale.
 *
 * Lenis + GSAP ScrollTrigger yalnızca `/journey` içinde tek saat (`gsap.ticker`)
 * üzerinde çalışır; `prefers-reduced-motion: reduce` ortamında tamamen kapalıdır.
 */
export function JourneyView({
  years,
  covers,
  eslikci,
  vibeCardId,
  userId,
}: JourneyViewProps) {
  const { t } = useT()
  const rootRef = useRef<HTMLDivElement>(null)
  const lenisRef = useRef<Lenis | null>(null)

  const eslikciYil = useMemo(() => new Map((eslikci?.years ?? []).map((y) => [y.year, y])), [eslikci])

  const doluYillar = useMemo(
    () =>
      years.filter((y) => {
        const e = eslikciYil.get(y.year)
        return e ? doluYilMi(e) : y.playCount >= DOLU_YIL_EN_AZ_DINLEME
      }),
    [years, eslikciYil],
  )

  const uclar = useMemo(() => yolculukUclari(doluYillar), [doluYillar])

  const bolumler = useMemo(
    () =>
      doluYillar.map((y, i) => {
        const temel = getJourneyYearColors(i, doluYillar.length)
        const karakter = applyYearCharacter(temel, {
          intensity: uclar.enYuksekCalma > 0 ? y.playCount / uclar.enYuksekCalma : 0.5,
          discovery: y.discoveryRate,
          spread: uclar.enYuksekCesitlilik > 0 ? y.genreVariety / uclar.enYuksekCesitlilik : 0.5,
        })
        const paket = getYearPalette(y)
        const palette: YearPalette =
          y.palette && paket.primary !== '#1e1b4b'
            ? paket
            : { primary: karakter.from, deep: karakter.to, accent: karakter.accent, glow: karakter.accent }
        return {
          y,
          palette,
          sahne: yilSahnesi(y, uclar),
          eslikci: eslikciYil.get(y.year) ?? kapaktanEslikci(y, covers[y.year] ?? []),
          yearCovers: covers[y.year] ?? [],
        }
      }),
    [doluYillar, uclar, eslikciYil, covers],
  )

  const ilkYil = doluYillar[0]?.year ?? null
  const sonYil = doluYillar[doluYillar.length - 1]?.year ?? null

  // Lenis + GSAP ScrollTrigger tek saat senkronizasyonu (reduced-motion'da kapalı)
  useEffect(() => {
    ScrollTrigger.config({ ignoreMobileResize: true })

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) {
      lenisRef.current = null
      return
    }

    // Fiziksel `lerp` akışı: tekerlek/trackpad'de anlık tepki, mobilde doğal ivme (`syncTouch: false`)
    const lenis = new Lenis({
      lerp: 0.095,
      wheelMultiplier: 0.95,
      smoothWheel: true,
      syncTouch: false,
      autoRaf: false,
    })

    lenisRef.current = lenis
    lenis.on('scroll', ScrollTrigger.update)

    const onTick = (time: number) => {
      lenis.raf(time * 1000)
    }

    gsap.ticker.add(onTick)
    gsap.ticker.lagSmoothing(0)

    let cancelled = false
    if (typeof document !== 'undefined' && 'fonts' in document) {
      void document.fonts.ready.then(() => {
        if (!cancelled) ScrollTrigger.refresh()
      })
    }

    return () => {
      cancelled = true
      gsap.ticker.remove(onTick)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [])

  // GSAP ScrollTrigger girişleri — hızlı tepkili, kesilebilir, yalnız GPU transform + opacity
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const revealNodes = gsap.utils.toArray<HTMLElement>('[data-j-reveal]')
        for (const el of revealNodes) {
          gsap.from(el, {
            y: 16,
            scale: 0.985,
            opacity: 0,
            duration: 0.52,
            ease: 'expo.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 92%',
              once: true,
              fastScrollEnd: true,
            },
          })
        }

        const staggerGroups = gsap.utils.toArray<HTMLElement>('[data-j-stagger]')
        for (const group of staggerGroups) {
          const items = group.querySelectorAll<HTMLElement>('[data-j-stagger-item]')
          if (items.length === 0) continue
          gsap.from(items, {
            y: 18,
            scale: 0.985,
            opacity: 0,
            duration: 0.48,
            stagger: 0.045,
            ease: 'expo.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: group,
              start: 'top 91%',
              once: true,
              fastScrollEnd: true,
            },
          })
        }
      })

      return () => mm.revert()
    },
    { scope: rootRef, dependencies: [bolumler.length] },
  )

  const handleScrollToId = useCallback((id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: 0, duration: 0.85 })
      return
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
  }, [])

  return (
    <div ref={rootRef} className={styles.odysseyRoot}>
      {/* Effect 10: Tek statik film gren katmanı */}
      <div className="journey-film-grain" aria-hidden />

      <div className={styles.deckExitFixed}>
        <Link href="/recap" className={styles.deckExit} aria-label={t('journey.view.exitAriaLabel')}>
          <span className={styles.deckExitArrow} aria-hidden>←</span>
          <span className={styles.deckExitLabel}>Recap</span>
        </Link>
      </div>

      <YearRail years={doluYillar} onJump={handleScrollToId} />

      <main className={styles.odysseyStream}>
        <section id="hero" data-journey-section className={styles.heroSection}>
          <JourneyHero vibeCardId={vibeCardId} userSeed={userId} hideExit hideScrollCue={false} />
        </section>

        {eslikci && (eslikci.lifetime.artists.length > 0 || eslikci.lifetime.enduring.length > 0) ? (
          <JourneyCompanions
            lifetime={eslikci.lifetime}
            firstYear={ilkYil}
            onBegin={() => ilkYil && handleScrollToId(`year-${ilkYil}`)}
          />
        ) : (
          <span id="companions" data-journey-section aria-hidden />
        )}

        {bolumler.map(({ y, palette, sahne, eslikci: e, yearCovers }, i) => {
          const onceki = i > 0 ? bolumler[i - 1] : null
          return (
            <div key={y.year} className={styles.yearWrapper}>
              {y.isBreakpoint && onceki ? (
                <div className={styles.tectonicRift}>
                  <TectonicSplit
                    prevYear={onceki.y}
                    breakpointYear={y}
                    prevPalette={onceki.palette}
                    breakPalette={palette}
                  />
                </div>
              ) : null}
              <YearChapter
                index={i + 1}
                year={y}
                eslikci={e}
                covers={yearCovers}
                sahne={sahne}
                palette={palette}
                isBreak={y.isBreakpoint}
                isFirst={i === 0}
              />
            </div>
          )
        })}

        <section id="today" data-journey-section className={styles.odysseySection}>
          <div className={styles.todayStage}>
            <JourneyFinale
              startYear={ilkYil ?? undefined}
              endYear={sonYil ?? undefined}
              onRestart={() => handleScrollToId('hero')}
            />
          </div>
        </section>
      </main>
    </div>
  )
}
