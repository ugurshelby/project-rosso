'use client'

import { useCallback, useMemo, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'motion/react'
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
import { useJourneyDeck } from './use-journey-deck'
import styles from './journey-view.module.css'

interface JourneyViewProps {
  arc: JourneyArc
  years: JourneyYear[]
  covers: Record<number, JourneyCover[]>
  vibeCardId: VibeCardId
  userId: string
  carSessions: CarSessionSummary | null
  hasL3: boolean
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
  const deck = useJourneyDeck({ years })

  const [perspectives, setPerspectives] = useState<Record<number, YearPerspective>>({})
  const [showTectonic, setShowTectonic] = useState(false)
  const [audioActive, setAudioActive] = useState(false)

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

  // Rekor kıyaslaması tek kaynaktan — hem etiket hem rozet buradan beslenir.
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

  // Active palette and colors bound to the currently displayed chapter
  const activePalette = useMemo(() => {
    if (deck.activeChapter.type === 'origin') {
      const firstY = years[0]
      return firstY ? getYearPalette(firstY) : { primary: '#1e1b4b', glow: '#6366f1', accent: '#ec4899', deep: '#050508' }
    }
    if (deck.activeChapter.type === 'today') {
      const lastY = years[years.length - 1]
      return lastY ? getYearPalette(lastY) : { primary: '#1e1b4b', glow: '#6366f1', accent: '#ec4899', deep: '#050508' }
    }
    const yearData = years.find((y) => y.year === deck.activeChapter.year)
    return yearData ? getYearPalette(yearData) : (extractedPalettes[0] ?? { primary: '#1e1b4b', glow: '#6366f1', accent: '#ec4899', deep: '#050508' })
  }, [deck.activeChapter, years, extractedPalettes])

  const activeColors = useMemo(() => {
    if (deck.activeChapter.type === 'origin') {
      return getJourneyYearColors(0, years.length)
    }
    if (deck.activeChapter.type === 'today') {
      return getJourneyYearColors(years.length - 1, years.length)
    }
    const idx = years.findIndex((y) => y.year === deck.activeChapter.year)
    const yearData = years[idx]
    if (!yearData) return getJourneyYearColors(0, years.length)
    return palette.get(yearData.year) ?? getJourneyYearColors(idx >= 0 ? idx : 0, years.length)
  }, [deck.activeChapter, years, palette])

  // Chapter slide transitions: directional Apple-spring slide
  const slideVariants = useMemo(
    () => ({
      enter: (direction: number) => ({
        x: reduced ? 0 : direction > 0 ? 56 : -56,
        opacity: 0,
        scale: reduced ? 1 : 0.985,
      }),
      center: {
        x: 0,
        opacity: 1,
        scale: 1,
        transition: springFor(!!reduced, SPRING_UI),
      },
      exit: (direction: number) => ({
        x: reduced ? 0 : direction > 0 ? -56 : 56,
        opacity: 0,
        scale: reduced ? 1 : 0.985,
        transition: springFor(!!reduced, { type: 'spring', bounce: 0, duration: 0.28 }),
      }),
    }),
    [reduced],
  )

  return (
    <div
      className={styles.deckRoot}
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
      {/* Deep Background Plane: Translucent vinyl silhouette */}
      <div className={styles.deepPlane} aria-hidden>
        <div className={styles.vinylSilhouette} />
      </div>

      {/* Unified Single-Layer CSS Scrim with CSS Houdini @property transitions */}
      <div className={styles.unifiedScrim} aria-hidden />

      {/* Luminous Central Spine */}
      <div className={styles.luminousSpine} aria-hidden />

      {/* ── Persistent Top Navigation Bar ─────────────────────────────── */}
      <header className={styles.deckHeader}>
        <Link href="/recap" className={styles.deckExit} aria-label="Recap arşivine dön">
          <span className={styles.deckExitArrow} aria-hidden>←</span>
          <span className={styles.deckExitLabel}>Recap archive</span>
        </Link>

        <div className={styles.deckRailWrap}>
          <JourneyChapterRail
            years={years}
            activeChapterId={deck.activeChapter.id}
            onChapterSelect={deck.goToChapter}
          />
        </div>

        <div className={styles.deckHeaderRight}>
          <span className={styles.deckChapterBadge}>
            {deck.activeChapter.type === 'origin'
              ? 'Prologue'
              : deck.activeChapter.type === 'today'
              ? 'Epilogue'
              : `${deck.activeChapter.year}`}
          </span>
        </div>
      </header>

      {/* ── Main Viewport Stage (Directional AnimatePresence) ─────────── */}
      <main
        className={styles.deckViewport}
        {...deck.touchHandlers}
        tabIndex={0}
        aria-label="Journey stage content"
      >
        <AnimatePresence mode="popLayout" custom={deck.direction} initial={false}>
          <motion.div
            key={deck.activeChapter.id}
            custom={deck.direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className={styles.chapterSlide}
          >
            {/* ══ Chapter 0: Origin (The Beginning) ══════════════════════ */}
            {deck.activeChapter.type === 'origin' && (
              <div className={styles.originStage}>
                <div className={styles.originHeroWrap}>
                  <JourneyHero
                    vibeCardId={vibeCardId}
                    userSeed={userId}
                    hideExit
                    hideScrollCue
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
                      onClick={deck.next}
                      aria-label={`Yolculuğa başla, ${years[0]?.year} yılına geç`}
                    >
                      <span className={styles.startJourneyText}>
                        Müzikal Yolculuğa Başla ({years[0]?.year})
                      </span>
                      <span className={styles.startJourneyArrow} aria-hidden>→</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ══ Annual Chapters (1..N) ════════════════════════════════ */}
            {deck.activeChapter.type === 'year' && (() => {
              const y = years.find((item) => item.year === deck.activeChapter.year)!
              const sahne = sahneler.get(y.year)!
              const yearPalette = getYearPalette(y)
              const yearCovers = covers[y.year] ?? []
              const microMilestones = buildMicroMilestones(y, peaks)
              const activePerspective = getPerspective(y.year)
              const latent = getYearLatent(y)
              const hamEtiket = eraLabelFromYear(y, peaks.plays)
              const eraLabel = etiketSahneyleCelisiyorMu(hamEtiket, sahne.tur) ? '' : hamEtiket
              const isBreak = y.isBreakpoint
              const yearIdx = years.findIndex((item) => item.year === y.year)
              const prevYearObj = isBreak && yearIdx > 0 ? years[yearIdx - 1] ?? null : null

              return (
                <div
                  className={styles.yearStage}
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
                  {/* Left Column: Year Identity, Manset, Milestones & Perspective Switcher */}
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
                          <li key={m} className={styles.microMilestone}>
                            {m}
                          </li>
                        ))}
                      </ul>
                    )}

                    {/* Segmented Perspective Switcher */}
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

                    {/* Breakpoint Year: Tectonic Shift Inspector Toggle */}
                    {isBreak && prevYearObj && (
                      <button
                        type="button"
                        className={`${styles.tectonicToggleBtn} ${showTectonic ? styles.tectonicToggleBtnActive : ''}`}
                        onClick={() => setShowTectonic((prev) => !prev)}
                        aria-expanded={showTectonic}
                      >
                        <span>{showTectonic ? 'Görsel Gezegene Dön' : '⚡ Tektonik Kırılmayı İncele'}</span>
                      </button>
                    )}
                  </div>

                  {/* Right Column: Active Interactive Canvas */}
                  <div className={styles.yearCanvasCol}>
                    {isBreak && prevYearObj && showTectonic ? (
                      <motion.div
                        key={`${y.year}-tectonic`}
                        initial={reduced ? false : { opacity: 0, scale: 0.97 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={springFor(!!reduced)}
                        className={styles.tectonicEmbed}
                      >
                        <TectonicSplit
                          prevYear={prevYearObj}
                          breakpointYear={y}
                          prevPalette={getYearPalette(prevYearObj)}
                          breakPalette={yearPalette}
                        />
                      </motion.div>
                    ) : (
                      <div className={styles.perspectiveStage}>
                        {activePerspective === 'orbit' && (
                          <motion.div
                            key={`${y.year}-orbit`}
                            initial={reduced ? false : { opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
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
                            initial={reduced ? false : { opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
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
                            initial={reduced ? false : { opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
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
                    )}
                  </div>
                </div>
              )
            })()}

            {/* ══ Final Chapter: Today & Epilogue ════════════════════════ */}
            {deck.activeChapter.type === 'today' && (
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
                        onClick={() => deck.goToChapter('origin')}
                      >
                        <span aria-hidden>←</span>
                        <span>Başa Dön</span>
                      </button>

                      <Link href="/recap" className={styles.finaleCta}>
                        Recap arşivine dön
                      </Link>
                    </div>
                  </div>
                </section>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* ── Persistent Bottom Navigation Bar ──────────────────────────── */}
      <footer className={styles.deckFooter}>
        <button
          type="button"
          className={styles.deckNavBtn}
          onClick={deck.prev}
          disabled={!deck.hasPrev}
          aria-label="Önceki bölüm"
        >
          <span className={styles.deckNavIcon} aria-hidden>←</span>
          <span className={styles.deckNavText}>
            {deck.hasPrev
              ? deck.currentIndex === 1
                ? 'Origin'
                : `${years[deck.currentIndex - 2]?.year ?? 'Önceki'}`
              : 'Başlangıç'}
          </span>
        </button>

        <div className={styles.deckProgress}>
          <span className={styles.deckProgressCount}>
            Bölüm {deck.currentIndex + 1} / {deck.chapters.length}
          </span>
          <span className={styles.deckProgressHint}>
            ← → ok tuşları veya kaydır
          </span>
        </div>

        <button
          type="button"
          className={styles.deckNavBtn}
          onClick={deck.next}
          disabled={!deck.hasNext}
          aria-label="Sonraki bölüm"
        >
          <span className={styles.deckNavText}>
            {deck.hasNext
              ? deck.currentIndex === 0
                ? `${years[0]?.year ?? 'İlk Yıl'}`
                : deck.currentIndex === deck.chapters.length - 2
                ? 'Today'
                : `${years[deck.currentIndex]?.year ?? 'Sonraki'}`
              : 'Son'}
          </span>
          <span className={styles.deckNavIcon} aria-hidden>→</span>
        </button>
      </footer>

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
        <span>{audioActive ? '55Hz Resonance: Active' : '55Hz: Opt-in'}</span>
      </button>
    </div>
  )
}
