'use client'

import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { motion, useScroll, useVelocity, useSpring, useTransform } from 'motion/react'
import { Music } from 'lucide-react'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { CoverArt, sizedUrl } from '@/components/media/cover-art'
import { formatMinutes } from '@/components/catalog/listening-stats'
import {
  getJourneyYearColors,
  blendJourneyYearColors,
  blendYearPalettes,
  eraLabelFromYear,
  applyYearCharacter,
  characterAngle,
  characterFocusX,
} from '@/lib/journey/palette'
import { springFor } from '@/lib/motion/apple-spring'
import {
  yilSahnesi,
  yolculukUclari,
  mansetOlcegi,
  etiketSahneyleCelisiyorMu,
} from '@/lib/journey/yil-sahnesi'
import { journeyColorIndexFromSections } from '@/lib/journey/scroll-gradient'
import { buildMicroMilestones, computeJourneyPeaks } from '@/lib/journey/covers'
import { displayTrackTitle } from '@/lib/journey/display-title'
import {
  getYearLatent,
  getYearPalette,
  type JourneyArc,
  type JourneyCover,
  type JourneyYear,
  type YearPalette,
} from '@/lib/journey/types'
import type { VibeCardId } from '@/lib/vibe-cards/data'
import type { CarSessionSummary } from '@/lib/journey/car-sessions'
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

/**
 * Musical Journey — "Hayat Arşivi" (2026-07-15 v2, spec:
 * docs/vision/journey-v2-hayat-arsivi-spec.md).
 *
 * ── v1 → v2 değişikliği ──
 * v1 "müzik + anket + anlatı" hissi veriyordu — düz istatistik listesi, dikey
 * timeline. v2 her yılı bir "bölüm" gibi açan bir KAPAK ekliyor (mikro başlık +
 * ritüel rozeti), timeline'ı yatay/üstte/tıklanabilir yapıyor, ve anı-merkezli
 * mikro milestone'lar serpiştiriyor. Referans metafor: Apple Photos Memories,
 * Spotify Wrapped değil.
 *
 * Renk hâlâ TÜRE değil YOLCULUĞUN EVRESİNE bağlı (bkz. lib/journey/palette.ts,
 * bu karar DEĞİŞMEDİ — spec §1.8).
 */

interface JourneyViewProps {
  arc: JourneyArc
  years: JourneyYear[]
  covers: Record<number, JourneyCover[]>
  vibeCardId: VibeCardId
  userId: string
  carSessions: CarSessionSummary | null
  hasL3: boolean
}

function pct(v: number): string {
  return `${Math.round(v * 100)}%`
}


function formatPlayedAt(iso: string): string {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })
  } catch {
    return ''
  }
}

/** Evre etiketi — mono çip yerine bölüm başlığı (sentence case). */
function formatEraChapter(label: string): string {
  return label
    .toLocaleLowerCase('en-US')
    .split(' ')
    .map((word) => word.charAt(0).toLocaleUpperCase('en-US') + word.slice(1))
    .join(' ')
}

const nf = new Intl.NumberFormat('en-US')

export type YearPerspective = 'orbit' | 'circadian' | 'obsessions'

export function JourneyView({
  arc,
  years,
  covers,
  vibeCardId,
  userId,
  carSessions,
  hasL3,
}: JourneyViewProps) {
  const reduced = usePrefersReducedMotion()
  const [activeYear, setActiveYear] = useState<number>(years[0]?.year ?? 0)
  const [perspectives, setPerspectives] = useState<Record<number, YearPerspective>>({})
  const [scrollColors, setScrollColors] = useState(() =>
    getJourneyYearColors(0, years.length || 1),
  )
  const sectionRefs = useRef(new Map<number, HTMLElement>())
  const rafRef = useRef(0)

  const getPerspective = useCallback(
    (year: number): YearPerspective => perspectives[year] ?? 'orbit',
    [perspectives],
  )

  const handleSelectPerspective = useCallback(
    (year: number, p: YearPerspective) => {
      journeyAudio.pulseBoundary(0.35)
      setPerspectives((prev) => ({ ...prev, [year]: p }))
    },
    [],
  )

  /*
   * Yolculuğun uç değerleri — sahne ve karakter seçimi bunlara göre
   * KIYASLA yapılır, sabit eşiklerle değil (bkz. yil-sahnesi.ts).
   */
  const uclar = useMemo(() => yolculukUclari(years), [years])

  /** Her yılın sahnesi (manşet + ağırlık) — kompozisyonu bu belirler. */
  const sahneler = useMemo(() => {
    const m = new Map<number, ReturnType<typeof yilSahnesi>>()
    years.forEach((y) => m.set(y.year, yilSahnesi(y, uclar)))
    return m
  }, [years, uclar])

  const palette = useMemo(() => {
    const m = new Map<number, ReturnType<typeof getJourneyYearColors>>()
    /*
     * Renk artık iki katmanlı (2026-08-13, Efendim'in talimatı):
     *   ① konum  → yolculuk gradyanı (soğuk → ateş → dingin)
     *   ② karakter → o yılın kendi verisi (yoğunluk, keşif, dağınıklık)
     *
     * Önceden yalnız ① vardı; bu yüzden 30.000 çalmalık yıl ile 2.000
     * çalmalık yıl, sıradaki yerleri aynıysa BİREBİR aynı görünüyordu.
     * Efendim'in *"yılların karakteri yok veriye göre"* tespitinin
     * teknik karşılığı buydu.
     */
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
  const [livePalette, setLivePalette] = useState<YearPalette>(
    () => extractedPalettes[0] ?? { primary: '#1e1b4b', glow: '#6366f1', accent: '#ec4899', deep: '#050508' },
  )

  const paletteArray = useMemo(
    () => years.map((_, i) => getJourneyYearColors(i, years.length)),
    [years],
  )

  // Rekor kıyaslaması tek kaynaktan — hem etiket hem rozet buradan beslenir.
  const peaks = useMemo(() => computeJourneyPeaks(years), [years])

  const registerRef = useCallback((year: number, el: HTMLElement | null) => {
    if (el) sectionRefs.current.set(year, el)
    else sectionRefs.current.delete(year)
  }, [])

  const scrollToYear = useCallback(
    (year: number) => {
      sectionRefs.current.get(year)?.scrollIntoView({
        behavior: reduced ? 'auto' : 'smooth',
        block: 'start',
      })
    },
    [reduced],
  )

  useEffect(() => {
    const syncFromScroll = () => {
      rafRef.current = 0
      const sections = years
        .map((y) => sectionRefs.current.get(y.year))
        .filter((el): el is HTMLElement => el != null)

      const continuous = journeyColorIndexFromSections(sections)
      const index = reduced ? Math.round(continuous) : continuous
      setScrollColors(blendJourneyYearColors(index, paletteArray))
      setLivePalette(blendYearPalettes(index, extractedPalettes))

      const yearIdx = Math.min(
        years.length - 1,
        Math.max(0, Math.round(continuous)),
      )
      const nextYear = years[yearIdx]?.year ?? years[0]?.year ?? 0
      setActiveYear((prev) => (prev === nextYear ? prev : nextYear))
    }

    const onScroll = () => {
      if (!rafRef.current) {
        rafRef.current = requestAnimationFrame(syncFromScroll)
      }
    }

    syncFromScroll()
    const afterMount = window.setTimeout(syncFromScroll, 0)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      window.clearTimeout(afterMount)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [years, paletteArray, extractedPalettes, reduced])

  const { scrollY } = useScroll()
  const scrollVelocity = useVelocity(scrollY)
  const deepPlaneY = useTransform(scrollY, (y) => (reduced ? 0 : y * 0.2))
  const spinePlaneY = useTransform(scrollY, (y) => (reduced ? 0 : y * 0.3))
  const dilationRaw = useTransform(scrollVelocity, (v) => 1 + Math.min(0.025, Math.abs(v) * 0.00004))
  const kineticScale = useSpring(dilationRaw, { stiffness: 380, damping: 34 })

  const [audioActive, setAudioActive] = useState(false)
  const prevYearRef = useRef(activeYear)

  // Chapter boundary crossing -> Android Chrome vibrate(8) + optional 55Hz audio pulse
  useEffect(() => {
    if (prevYearRef.current !== activeYear && activeYear !== 0) {
      prevYearRef.current = activeYear
      journeyAudio.pulseBoundary(1.0)
    }
  }, [activeYear])

  const breakIndex = years.findIndex((y) => y.isBreakpoint)
  const breakpointYear = breakIndex > 0 ? years[breakIndex] : null
  const prevOfBreak = breakIndex > 0 ? years[breakIndex - 1] : null

  const totalPlays = years.reduce((s, y) => s + y.playCount, 0)
  const parsedFirstListenYear = new Date(arc.firstTrack.playedAt).getFullYear()
  const journeyStartYear = Number.isFinite(parsedFirstListenYear)
    ? parsedFirstListenYear
    : (years[0]?.year ?? new Date().getFullYear())
  const journeyEndYear = years[years.length - 1]?.year ?? new Date().getFullYear()

  const activeYearData = years.find((y) => y.year === activeYear) ?? years[0]
  const activeExtractedPalette = activeYearData ? getYearPalette(activeYearData) : null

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

  return (
    <div
      className={styles.page}
      style={
        {
          '--j-from': scrollColors.from,
          '--j-to': scrollColors.to,
          '--j-accent': livePalette.accent,
          '--j-accent-fg': scrollColors.accentFg,
          '--j-glow': livePalette.glow,
          '--j-primary': livePalette.primary,
          '--j-deep': livePalette.deep,
          '--j-active-glow': livePalette.glow,
          '--j-active-primary': livePalette.primary,
          '--j-active-accent': livePalette.accent,
          '--j-active-deep': livePalette.deep,
        } as CSSProperties
      }
    >
      {/* Deep Background Plane (0.2x Parallax): Translucent vinyl silhouette & album radiance */}
      <motion.div
        className={styles.deepPlane}
        style={{ y: deepPlaneY }}
        aria-hidden
      >
        <div className={styles.vinylSilhouette} />
      </motion.div>

      {/* Unified Single-Layer CSS Scrim with CSS Houdini @property transitions */}
      <div className={styles.unifiedScrim} aria-hidden />

      {/* Luminous Central Spine (1.3x Parallax) */}
      <motion.div
        className={styles.luminousSpine}
        style={{ y: spinePlaneY }}
        aria-hidden
      />

      <JourneyHero vibeCardId={vibeCardId} userSeed={userId} />

      <JourneyOrigin
        arc={originArc}
        totalPlays={totalPlays}
        journeyStartYear={journeyStartYear}
        journeyEndYear={journeyEndYear}
      />

      <JourneyChapterRail
        years={years}
        activeYear={activeYear}
        onYearSelect={scrollToYear}
      />

      <div className={styles.pageSpine} aria-hidden />

      {/* Foreground Plane (1.0x Parallax): Kinetic dilation on fast scroll */}
      <motion.div
        className={styles.shell}
        style={{ scale: reduced ? 1 : kineticScale }}
      >
        {/* ── Katman 1+2: yıllar, her biri kendi KAPAĞIYLA açılır ──────────── */}
        <ol className={styles.timeline}>
          {years.map((y, i) => {
            const c = palette.get(y.year)!
            const yearCovers = covers[y.year] ?? []
            const microMilestones = buildMicroMilestones(y, peaks)
            const sahne = sahneler.get(y.year)!
            const latent = getYearLatent(y)
            const yearPalette = getYearPalette(y)

            const hamEtiket = eraLabelFromYear(y, peaks.plays)
            const eraLabel = etiketSahneyleCelisiyorMu(hamEtiket, sahne.tur) ? '' : hamEtiket

            return (
              <Fragment key={y.year}>
                <li
                  className={styles.yearBlock}
                  data-year={y.year}
                  data-sahne={sahne.tur}
                  ref={(el) => registerRef(y.year, el)}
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
                <motion.div
                  className={styles.yearCover}
                  initial={reduced ? false : { opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-15% 0px' }}
                  transition={springFor(!!reduced)}
                >
                  <header className={styles.yearHead}>
                    <span className={styles.yearNum}>{y.year}</span>
                    {eraLabel ? (
                      <div className={styles.yearMeta}>
                        <p className={styles.yearChapter}>{formatEraChapter(eraLabel)}</p>
                      </div>
                    ) : null}
                  </header>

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

                  {(y.isBreakpoint || microMilestones.length > 0) && (
                    <ul className={styles.microMilestones}>
                      {y.isBreakpoint ? (
                        <li className={styles.microMilestone}>Break year</li>
                      ) : null}
                      {microMilestones.map((m) => (
                        <li key={m} className={styles.microMilestone}>
                          {m}
                        </li>
                      ))}
                    </ul>
                  )}
                </motion.div>

                {/* ── Segmented Perspective Controller per Year ── */}
                {(() => {
                  const activePerspective = getPerspective(y.year)

                  return (
                    <div className={styles.yearNarrative}>
                      <div
                        className={styles.perspectiveBar}
                        role="tablist"
                        aria-label={`Visual perspective for ${y.year}`}
                      >
                        <button
                          type="button"
                          role="tab"
                          aria-selected={activePerspective === 'orbit'}
                          className={`${styles.perspectiveBtn} ${activePerspective === 'orbit' ? styles.perspectiveBtnActive : ''}`}
                          onClick={() => handleSelectPerspective(y.year, 'orbit')}
                        >
                          <span className={styles.perspectiveIcon} aria-hidden>🌌</span>
                          <span className={styles.perspectiveText}>Solar Orbit</span>
                        </button>

                        <button
                          type="button"
                          role="tab"
                          aria-selected={activePerspective === 'circadian'}
                          className={`${styles.perspectiveBtn} ${activePerspective === 'circadian' ? styles.perspectiveBtnActive : ''}`}
                          onClick={() => handleSelectPerspective(y.year, 'circadian')}
                        >
                          <span className={styles.perspectiveIcon} aria-hidden>🌅</span>
                          <span className={styles.perspectiveText}>Daylight Arc</span>
                        </button>

                        <button
                          type="button"
                          role="tab"
                          aria-selected={activePerspective === 'obsessions'}
                          className={`${styles.perspectiveBtn} ${activePerspective === 'obsessions' ? styles.perspectiveBtnActive : ''}`}
                          onClick={() => handleSelectPerspective(y.year, 'obsessions')}
                        >
                          <span className={styles.perspectiveIcon} aria-hidden>☄️</span>
                          <span className={styles.perspectiveText}>Obsessions</span>
                        </button>
                      </div>

                      {/* ── Active Perspective Stage ── */}
                      <div className={styles.perspectiveStage}>
                        {activePerspective === 'orbit' && (
                          <motion.div
                            key={`${y.year}-orbit`}
                            initial={reduced ? false : { opacity: 0, y: 10, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={springFor(!!reduced)}
                          >
                            <GravitationalOrbit
                              year={y.year}
                              covers={yearCovers}
                              discoveryRate={y.discoveryRate}
                              totalMinutes={y.totalMinutes}
                              playCount={y.playCount}
                              palette={yearPalette}
                            />
                          </motion.div>
                        )}

                        {activePerspective === 'circadian' && (
                          <motion.div
                            key={`${y.year}-circadian`}
                            initial={reduced ? false : { opacity: 0, y: 10, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={springFor(!!reduced)}
                          >
                            <DaylightHorizon
                              year={y.year}
                              circadian={latent.circadianDrift}
                              intentionality={latent.intentionality}
                              rejection={latent.rejectionSignature}
                              palette={yearPalette}
                            />
                          </motion.div>
                        )}

                        {activePerspective === 'obsessions' && (
                          <motion.div
                            key={`${y.year}-obsessions`}
                            initial={reduced ? false : { opacity: 0, y: 10, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={springFor(!!reduced)}
                          >
                            <ObsessionTopologyWidget
                              year={y.year}
                              obsession={latent.obsessionTopology}
                              rejection={latent.rejectionSignature}
                              palette={yearPalette}
                              covers={yearCovers}
                            />
                          </motion.div>
                        )}
                      </div>
                    </div>
                  )
                })()}
              </li>
              {i < years.length - 1 && (
                <li key={`connector-${y.year}`} className={styles.connectorItem} aria-hidden>
                  <div
                    className={styles.yearConnector}
                    style={
                      {
                        '--y-glow': yearPalette.glow,
                        '--y-accent': yearPalette.accent,
                      } as CSSProperties
                    }
                  >
                    <div className={styles.connectorLine} />
                    <div className={styles.connectorNode}>
                      <span className={styles.connectorNodePulse} />
                      <span className={styles.connectorNodeDot} />
                    </div>
                    <div className={styles.connectorLineDown} />
                  </div>
                </li>
              )}
            </Fragment>
          )
          })}
        </ol>

        {/* ── Katman 3: The Tectonic Split (Break spine via SVG clip-path fracture) ────── */}
        {breakpointYear && prevOfBreak && (
          <TectonicSplit
            prevYear={prevOfBreak}
            breakpointYear={breakpointYear}
            prevPalette={getYearPalette(prevOfBreak)}
            breakPalette={getYearPalette(breakpointYear)}
          />
        )}

        <section className={styles.today} aria-label="Today">
          <div className={styles.todayStage}>
            {arc.lastTrack.trackId ? (
              <div className={styles.todayCoverFrame}>
                <CoverArt
                  kind="track"
                  id={arc.lastTrack.trackId}
                  src={arc.lastTrack.imageUrl ? sizedUrl(arc.lastTrack.imageUrl, 120) : null}
                  size={120}
                  alt={`${arc.lastTrack.artist} — ${arc.lastTrack.title}`}
                  className={styles.todayCover}
                  fallback={<Music size={24} aria-hidden />}
                />
                <span className={styles.todayCoverGlow} aria-hidden />
              </div>
            ) : null}
            <div className={styles.todayPlaque}>
              <span className={styles.todayEyebrow}>Today</span>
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
            {!hasL3 ? (
              <LockedPreview
                badgeLabel="Katman 3 · Teknik Log ZIP’i Gerekir"
                title="Sürüş Hafızası"
                description="Rosso, araç içi Bluetooth/CarPlay seanslarını inceleyerek direksiyon başındaki en uzun yoldaşlarını ve sürüş karakterini ortaya çıkarır."
                ctaText="ZIP Yükle"
                href="/data"
              >
                <div className={styles.carBentoCard} style={{ opacity: 0.45, pointerEvents: 'none' }} aria-hidden>
                  <div className={styles.carBentoHeader}>
                    <h3 className={styles.carBentoTitle}>Sürüş Hafızası</h3>
                    <span className={styles.carBentoStat}>42.8 saat / 86 seans</span>
                  </div>
                  <div className={styles.carBentoTracks}>
                    <div className={styles.carBentoTrackItem}>
                      <div className={styles.carBentoTrackInfo}>
                        <span className={styles.carBentoTrackTitle}>Nightcall</span>
                        <span className={styles.carBentoTrackArtist}>Kavinsky</span>
                      </div>
                      <span className={styles.carBentoTrackPlays}>34 çalma</span>
                    </div>
                    <div className={styles.carBentoTrackItem}>
                      <div className={styles.carBentoTrackInfo}>
                        <span className={styles.carBentoTrackTitle}>Midnight City</span>
                        <span className={styles.carBentoTrackArtist}>M83</span>
                      </div>
                      <span className={styles.carBentoTrackPlays}>28 çalma</span>
                    </div>
                  </div>
                </div>
              </LockedPreview>
            ) : carSessions ? (
              <div className={styles.carBentoCard}>
                <div className={styles.carBentoHeader}>
                  <h3 className={styles.carBentoTitle}>Sürüş Hafızası</h3>
                  <span className={styles.carBentoStat}>
                    {nf.format(carSessions.hours)} saat / {carSessions.sessions} seans
                  </span>
                </div>
                <div className={styles.carBentoTracks}>
                  {carSessions.topTracks.length > 0 ? (
                    carSessions.topTracks.map((t, idx) => (
                      <div key={idx} className={styles.carBentoTrackItem}>
                        <div className={styles.carBentoTrackInfo}>
                          <span className={styles.carBentoTrackTitle}>{t.title}</span>
                          <span className={styles.carBentoTrackArtist}>{t.artist}</span>
                        </div>
                        <span className={styles.carBentoTrackPlays}>{t.plays} çalma</span>
                      </div>
                    ))
                  ) : (
                    <div className={styles.carBentoEmpty}>Kayıtlı şarkı bulunamadı</div>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </section>

        <section className={styles.finale} aria-label="Yolculuk sonu">
          <div className={styles.finaleHorizon} aria-hidden />
          <div className={styles.finaleBody}>
            <span className={styles.finaleEyebrow}>Yolculuk devam ediyor</span>
            <p className={styles.finaleLine}>
              Every listen is a new line —
              <br />
              the story doesn’t end here.
            </p>
            <Link href="/recap" className={styles.finaleCta}>
              Back to Recap archive
            </Link>
          </div>
        </section>
      </motion.div>

      {/* Micro-Tactile Acoustic Resonance Control (strictly opt-in 55Hz sub-oscillator) */}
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
        <span>{audioActive ? '55Hz Sub-resonance: Active' : '55Hz Resonance: Opt-in'}</span>
      </button>
    </div>
  )
}
