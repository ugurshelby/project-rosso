'use client'

import { useCallback, useMemo, useState, useEffect, useRef, type CSSProperties } from 'react'
import Link from 'next/link'
import { motion, useScroll, useSpring, useTransform } from 'motion/react'
import { Music } from 'lucide-react'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { CoverArt, sizedUrl } from '@/components/media/cover-art'
import {
  getJourneyYearColors,
  eraLabelFromYear,
  applyYearCharacter,
  characterAngle,
  characterFocusX,
} from '@/lib/journey/palette'
import { springFor, SPRING_UI } from '@/lib/motion/apple-spring'
import {
  yilSahnesi,
  yolculukUclari,
  mansetOlcegi,
  etiketSahneyleCelisiyorMu,
} from '@/lib/journey/yil-sahnesi'
import { buildMicroMilestones, computeJourneyPeaks } from '@/lib/journey/covers'
import { displayTrackTitle } from '@/lib/journey/display-title'
import {
  getYearLatent,
  getYearPalette,
  type JourneyArc,
  type JourneyCover,
  type JourneyYear,
} from '@/lib/journey/types'
import type { VibeCardId } from '@/lib/vibe-cards/data'
import { journeyAudio } from '@/lib/journey/journey-audio'
import { LockedPreview } from '@/components/ui/locked-preview'
import { GravitationalOrbit } from './gravitational-orbit'
import { DaylightHorizon } from './daylight-horizon'
import { TectonicSplit } from './tectonic-split'
import { ObsessionTopologyWidget } from './obsession-topology-widget'
import { JourneyHero } from './journey-hero'
import { JourneyOrigin } from './journey-origin'
import { JourneyChapterRail } from './journey-chapter-rail'
import styles from './journey-view.module.css'

interface JourneyViewProps {
  arc: JourneyArc
  years: JourneyYear[]
  covers: Record<number, JourneyCover[]>
  vibeCardId: VibeCardId
  userId: string
  hasL3: boolean
  carSessionsNode?: React.ReactNode
}

function formatPlayedAt(iso: string): string {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })
  } catch {
    return ''
  }
}

function formatEraChapter(label: string): string {
  return label
    .toLocaleLowerCase('en-US')
    .split(' ')
    .map((word) => word.charAt(0).toLocaleUpperCase('en-US') + word.slice(1))
    .join(' ')
}

export function JourneyView({
  arc,
  years,
  covers,
  vibeCardId,
  userId,
  hasL3,
  carSessionsNode,
}: JourneyViewProps) {
  const reduced = usePrefersReducedMotion()
  const [audioActive, setAudioActive] = useState(false)
  
  // Track active chapter for the floating compass and background color interpolation
  const [activeChapterId, setActiveChapterId] = useState<string>('origin')

  const containerRef = useRef<HTMLDivElement>(null)

  // Set up Intersection Observers for each section to update activeChapterId
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveChapterId(entry.target.id)
          }
        })
      },
      {
        root: null, // viewport
        rootMargin: '-40% 0px -40% 0px', // Trigger when section is roughly in the middle
        threshold: 0,
      }
    )

    const sections = document.querySelectorAll('[data-journey-section]')
    sections.forEach((sec) => observer.observe(sec))

    return () => observer.disconnect()
  }, [years])

  const uclar = useMemo(() => yolculukUclari(years), [years])

  const sahneler = useMemo(() => {
    const m = new Map<number, ReturnType<typeof yilSahnesi>>()
    years.forEach((y) => m.set(y.year, yilSahnesi(y, uclar)))
    return m
  }, [years, uclar])

  const palette = useMemo(() => {
    const m = new Map<number, ReturnType<typeof getJourneyYearColors>>()
    years.forEach((y, i) => {
      const temel = getJourneyYearColors(i, years.length)
      m.set(
        y.year,
        applyYearCharacter(temel, {
          intensity: y.playCount / uclar.enYuksekCalma,
          discovery: y.discoveryRate,
          spread: y.genreVariety / uclar.enYuksekCesitlilik,
        }),
      )
    })
    return m
  }, [years, uclar])

  const extractedPalettes = useMemo(
    () => years.map((y) => getYearPalette(y)),
    [years],
  )

  const peaks = useMemo(() => computeJourneyPeaks(years), [years])

  const totalPlays = years.reduce((s, y) => s + y.playCount, 0)
  const parsedFirstListenYear = new Date(arc.firstTrack.playedAt).getFullYear()
  const journeyStartYear = Number.isFinite(parsedFirstListenYear)
    ? parsedFirstListenYear
    : (years[0]?.year ?? new Date().getFullYear())
  const journeyEndYear = years[years.length - 1]?.year ?? new Date().getFullYear()

  const originArc = useMemo(() => {
    if (arc.firstTrack.trackId) return arc
    const norm = (value: string) => value.trim().toLowerCase()
    const match =
      Object.values(covers)
        .flat()
        .find(
          (cover) =>
            norm(cover.title) === norm(arc.firstTrack.title) &&
            norm(cover.artist) === norm(arc.firstTrack.artist),
        ) ?? null

    if (!match) return arc
    return {
      ...arc,
      firstTrack: {
        ...arc.firstTrack,
        trackId: match.trackId,
        imageUrl: match.imageUrl,
      },
    }
  }, [arc, covers])

  // Active palette based on scroll spy
  const activePalette = useMemo(() => {
    if (activeChapterId === 'origin') {
      const firstY = years[0]
      return firstY ? getYearPalette(firstY) : { primary: '#1e1b4b', glow: '#6366f1', accent: '#ec4899', deep: '#050508' }
    }
    if (activeChapterId === 'today') {
      const lastY = years[years.length - 1]
      return lastY ? getYearPalette(lastY) : { primary: '#1e1b4b', glow: '#6366f1', accent: '#ec4899', deep: '#050508' }
    }
    const yearId = activeChapterId.replace('year-', '')
    const yearData = years.find((y) => y.year.toString() === yearId)
    return yearData ? getYearPalette(yearData) : (extractedPalettes[0] ?? { primary: '#1e1b4b', glow: '#6366f1', accent: '#ec4899', deep: '#050508' })
  }, [activeChapterId, years, extractedPalettes])

  const activeColors = useMemo(() => {
    if (activeChapterId === 'origin') {
      return getJourneyYearColors(0, years.length)
    }
    if (activeChapterId === 'today') {
      return getJourneyYearColors(years.length - 1, years.length)
    }
    const yearId = activeChapterId.replace('year-', '')
    const idx = years.findIndex((y) => y.year.toString() === yearId)
    const yearData = years[idx]
    if (!yearData) return getJourneyYearColors(0, years.length)
    return palette.get(yearData.year) ?? getJourneyYearColors(idx >= 0 ? idx : 0, years.length)
  }, [activeChapterId, years, palette])

  const handleCompassSelect = useCallback((id: string) => {
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' })
    }
  }, [])

  return (
    <div
      className={styles.odysseyRoot}
      ref={containerRef}
      style={
        {
          '--j-from': activeColors.from,
          '--j-to': activeColors.to,
          '--j-accent': activePalette.accent,
          '--j-accent-fg': activeColors.accentFg,
          '--j-glow': activePalette.glow,
          '--j-primary': activePalette.primary,
          '--j-deep': activePalette.deep,
          '--j-active-glow': activePalette.glow,
          '--j-active-primary': activePalette.primary,
          '--j-active-accent': activePalette.accent,
          '--j-active-deep': activePalette.deep,
        } as CSSProperties
      }
    >
      <div className={styles.deepPlane} aria-hidden>
        <div className={styles.vinylSilhouette} />
      </div>
      <div className={styles.unifiedScrim} aria-hidden />
      <div className={styles.luminousSpine} aria-hidden />

      {/* Floating Compass HUD */}
      <div className={styles.floatingCompassWrap}>
        <JourneyChapterRail
          years={years}
          activeChapterId={activeChapterId}
          onChapterSelect={handleCompassSelect}
        />
        <Link href="/recap" className={styles.deckExit} aria-label="Recap arşivine dön">
          <span className={styles.deckExitArrow} aria-hidden>←</span>
          <span className={styles.deckExitLabel}>Recap</span>
        </Link>
      </div>

      <main className={styles.odysseyStream}>
        
        {/* ══ Chapter 0: Origin (The Beginning) ══════════════════════ */}
        <section id="origin" data-journey-section className={styles.odysseySection}>
          <div className={styles.originStage}>
            <div className={styles.originHeroWrap}>
              <JourneyHero
                vibeCardId={vibeCardId}
                userSeed={userId}
                hideExit
                hideScrollCue={false}
              />
            </div>
            <div className={styles.originDetailsWrap}>
              <JourneyOrigin
                arc={originArc}
                totalPlays={totalPlays}
                journeyStartYear={journeyStartYear}
                journeyEndYear={journeyEndYear}
              />
              <div className={styles.originActionRow}>
                <button
                  type="button"
                  className={styles.startJourneyCta}
                  onClick={() => handleCompassSelect(`year-${years[0]?.year}`)}
                  aria-label={`Yolculuğa başla`}
                >
                  <span className={styles.startJourneyText}>Aşağı Kaydır</span>
                  <span className={styles.startJourneyArrow} aria-hidden>↓</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ══ Annual Chapters (1..N) ════════════════════════════════ */}
        {years.map((y, yearIdx) => {
          const sahne = sahneler.get(y.year)!
          const yearPalette = getYearPalette(y)
          const yearCovers = covers[y.year] ?? []
          const microMilestones = buildMicroMilestones(y, peaks)
          const latent = getYearLatent(y)
          const hamEtiket = eraLabelFromYear(y, peaks.plays)
          const eraLabel = etiketSahneyleCelisiyorMu(hamEtiket, sahne.tur) ? '' : hamEtiket
          const isBreak = y.isBreakpoint
          const prevYearObj = isBreak && yearIdx > 0 ? years[yearIdx - 1] ?? null : null

          return (
            <div key={`wrap-${y.year}`} className={styles.yearWrapper}>
              {/* Tectonic Rift between years if it's a break year */}
              {isBreak && prevYearObj && (
                <div className={styles.tectonicRift}>
                  <TectonicSplit
                    prevYear={prevYearObj}
                    breakpointYear={y}
                    prevPalette={getYearPalette(prevYearObj)}
                    breakPalette={yearPalette}
                  />
                </div>
              )}

              <section
                id={`year-${y.year}`}
                data-journey-section
                className={styles.odysseySection}
                style={
                  {
                    '--y-accent': yearPalette.accent,
                    '--y-from': yearPalette.primary,
                    '--y-to': yearPalette.deep,
                    '--y-glow': yearPalette.glow,
                    '--y-angle': `${characterAngle(y.genreVariety / uclar.enYuksekCesitlilik)}deg`,
                    '--y-focus-x': `${characterFocusX(y.discoveryRate)}%`,
                    '--y-manset': `${mansetOlcegi(sahne.agirlik)}rem`,
                  } as CSSProperties
                }
              >
                <div className={styles.yearSpread} data-sahne={sahne.tur}>
                  {/* Left Column: Identity & Typography */}
                  <div className={styles.yearInfoCol}>
                    <header className={styles.yearHead}>
                      <div className={styles.yearNumRow}>
                        <h2 className={styles.yearNum}>{y.year}</h2>
                        {isBreak ? (
                          <span className={styles.breakBadge} title="Break year: major genre mutation">
                            <span aria-hidden>🔥</span> Break year
                          </span>
                        ) : null}
                      </div>
                      {eraLabel ? (
                        <p className={styles.yearChapter}>{formatEraChapter(eraLabel)}</p>
                      ) : null}
                    </header>

                    <div className={styles.mansetBox}>
                      <p className={styles.manset}>
                        <span className={styles.mansetDeger}>
                          {sahne.mansetDeger.startsWith('%') ? (
                            <>
                              <span className={styles.mansetIsaret}>%</span>
                              {sahne.mansetDeger.slice(1)}
                            </>
                          ) : (
                            sahne.mansetDeger
                          )}
                        </span>
                        <span className={styles.mansetEtiket}>{sahne.mansetEtiket}</span>
                      </p>
                    </div>

                    {microMilestones.length > 0 && (
                      <ul className={styles.microMilestones}>
                        {microMilestones.map((m) => (
                          <li key={m} className={styles.microMilestone}>{m}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Right Column: Unified Bento Constellation */}
                  <div className={styles.yearCanvasCol}>
                    <div className={styles.constellationBento}>
                      <div className={styles.bentoPrimary}>
                        <GravitationalOrbit
                          year={y.year}
                          covers={yearCovers}
                          discoveryRate={y.discoveryRate}
                          totalMinutes={y.totalMinutes}
                          playCount={y.playCount}
                          palette={yearPalette}
                        />
                      </div>
                      <div className={styles.bentoSecondary}>
                        <DaylightHorizon
                          year={y.year}
                          circadian={latent.circadianDrift}
                          intentionality={latent.intentionality}
                          rejection={latent.rejectionSignature}
                          palette={yearPalette}
                        />
                      </div>
                      <div className={styles.bentoTertiary}>
                        <ObsessionTopologyWidget
                          year={y.year}
                          obsession={latent.obsessionTopology}
                          rejection={latent.rejectionSignature}
                          palette={yearPalette}
                          covers={yearCovers}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )
        })}

        {/* ══ Final Chapter: Today & Epilogue ════════════════════════ */}
        <section id="today" data-journey-section className={styles.odysseySection}>
          <div className={styles.todayStage}>
            <div className={styles.todayTopRow}>
              {arc.lastTrack.trackId ? (
                <div className={styles.todayCoverFrame}>
                  <CoverArt
                    kind="track"
                    id={arc.lastTrack.trackId}
                    src={arc.lastTrack.imageUrl ? sizedUrl(arc.lastTrack.imageUrl, 160) : null}
                    size={160}
                    alt={`${arc.lastTrack.artist} — ${arc.lastTrack.title}`}
                    className={styles.todayCover}
                    fallback={<Music size={32} aria-hidden />}
                  />
                  <span className={styles.todayCoverGlow} aria-hidden />
                </div>
              ) : null}

              <div className={styles.todayPlaque}>
                <span className={styles.todayEyebrow}>Latest listen</span>
                <p className={styles.todayArtist}>{arc.lastTrack.artist}</p>
                <p className={styles.todayTrack} title={arc.lastTrack.title}>
                  {displayTrackTitle(arc.lastTrack.title)}
                </p>
                {arc.lastTrack.playedAt ? (
                  <span className={styles.todayStamp}>{formatPlayedAt(arc.lastTrack.playedAt)}</span>
                ) : null}
              </div>
            </div>

            <div className={styles.carBentoContainer}>
              {carSessionsNode}
            </div>

            <section className={styles.finale} aria-label="Yolculuk sonu">
              <div className={styles.finaleHorizon} aria-hidden />
              <div className={styles.finaleBody}>
                <span className={styles.finaleEyebrow}>Yolculuk devam ediyor</span>
                <p className={styles.finaleLine}>
                  Every listen is a new line —
                  <br />
                  the story doesn’t end here.
                </p>
                <div className={styles.finaleActionRow}>
                  <button
                    type="button"
                    className={styles.finaleRestartBtn}
                    onClick={() => handleCompassSelect('origin')}
                  >
                    <span aria-hidden>↑</span>
                    <span>Başa Dön</span>
                  </button>

                  <Link href="/recap" className={styles.finaleCta}>
                    Recap arşivine dön
                  </Link>
                </div>
              </div>
            </section>
          </div>
        </section>

      </main>

      {/* Floating Acoustic Control */}
      <button
        type="button"
        className={styles.sonicResonanceToggle}
        onClick={async () => {
          const nextState = await journeyAudio.toggle()
          setAudioActive(nextState)
        }}
        aria-label="Toggle 55Hz Sub-resonance acoustic engine"
      >
        <span className={styles.sonicDot} data-active={audioActive} />
        <span>{audioActive ? '55Hz Active' : '55Hz: Opt-in'}</span>
      </button>
    </div>
  )
}

