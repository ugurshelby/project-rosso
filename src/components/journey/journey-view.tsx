'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { Music } from 'lucide-react'
import { useReducedMotion, AnimatePresence, motion } from 'motion/react'
import { CoverArt } from '@/components/media/cover-art'
import { Marquee } from '@/components/media/marquee'
import { getJourneyYearColors } from '@/lib/journey/palette'
import { MICRO_TITLE_BY_VIBE, RITUAL_BADGE_BY_KEY, buildMicroMilestones } from '@/lib/journey/covers'
import { MilestonesSurvey } from './milestones-survey'
import type { JourneyArc, JourneyCover, JourneyYear, RitualQuestionKey } from '@/lib/journey/read'
import type { VibePreset } from '@/lib/journey/narratives'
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
  narratives: Record<number, string>
  /** Yıl → o yılı seçen ritüel kategorileri (spec §1.3, çoklu rozet mümkün). */
  ritualBadgesByYear: Record<number, string[]>
  /** Yıl → milestones'ın vibe ekseninin ilk seçimi (kapak mikro başlığı, spec §1.2). */
  microTitleVibeByYear: Record<number, string>
  /** Milestones'ı zaten cevaplanmış yıllar — bottom sheet bunlarda tekrar açılmaz. */
  milestonesAnsweredYears: number[]
}

function pct(v: number): string {
  return `${Math.round(v * 100)}%`
}

function formatPlayedAt(iso: string): string {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
  } catch {
    return ''
  }
}

const nf = new Intl.NumberFormat('tr-TR')

export function JourneyView({
  arc,
  years,
  covers,
  narratives,
  ritualBadgesByYear,
  microTitleVibeByYear,
  milestonesAnsweredYears,
}: JourneyViewProps) {
  const reduced = useReducedMotion()
  const [activeYear, setActiveYear] = useState<number>(years[0]?.year ?? 0)
  const [answeredYears, setAnsweredYears] = useState<Set<number>>(new Set(milestonesAnsweredYears))
  const [surveySheetYear, setSurveySheetYear] = useState<number | null>(null)
  const sectionRefs = useRef(new Map<number, HTMLElement>())
  const seenYearsRef = useRef(new Set<number>())

  const palette = useMemo(() => {
    const m = new Map<number, ReturnType<typeof getJourneyYearColors>>()
    years.forEach((y, i) => m.set(y.year, getJourneyYearColors(i, years.length, y.playCount)))
    return m
  }, [years])

  const active = palette.get(activeYear) ?? getJourneyYearColors(0, years.length)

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

  // Görünürdeki yılı izle → arka plan gradyanı ona göre akar. Bir yıl İLK KEZ
  // görünür olduğunda (spec §1.4) ve milestones'ı cevaplanmamışsa bottom sheet
  // tetiklenir.
  useEffect(() => {
    const els = Array.from(sectionRefs.current.entries())
    if (els.length === 0) return

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (!visible) return
        const y = Number((visible.target as HTMLElement).dataset.year)
        if (Number.isNaN(y)) return
        setActiveYear(y)

        if (!seenYearsRef.current.has(y)) {
          seenYearsRef.current.add(y)
          if (!answeredYears.has(y)) {
            setSurveySheetYear(y)
          }
        }
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: [0, 0.25, 0.5, 0.75, 1] },
    )
    els.forEach(([, el]) => io.observe(el))
    return () => io.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [years])

  const breakpointYear = years.find((y) => y.isBreakpoint) ?? null
  const prevOfBreak = breakpointYear
    ? years[years.findIndex((y) => y.year === breakpointYear.year) - 1] ?? null
    : null

  const totalPlays = years.reduce((s, y) => s + y.playCount, 0)

  return (
    <div
      className={styles.page}
      style={
        {
          '--j-from': active.from,
          '--j-to': active.to,
          '--j-accent': active.accent,
          '--j-accent-fg': active.accentFg,
        } as CSSProperties
      }
    >
      {/* Akan arka plan — aktif yılın rengine yumuşak geçer */}
      <div className={styles.bg} aria-hidden />

      {/* ── Yatay üst timeline — "8 yıllık arşiv" hissini ilk saniyede verir
          (spec §1.5). rail'in dikey-sağ-kenar hâlinin yerini alır. ────────── */}
      <nav className={styles.hRail} aria-label="Yıllar">
        <div className={styles.hRailTrack}>
          {years.map((y, i) => {
            const isBreak = y.isBreakpoint
            return (
              <button
                key={y.year}
                type="button"
                className={`${styles.hRailDot} ${y.year === activeYear ? styles.hRailDotOn : ''} ${isBreak ? styles.hRailDotBreak : ''}`}
                onClick={() => scrollToYear(y.year)}
                aria-label={`${y.year} yılına git`}
                aria-current={y.year === activeYear ? 'true' : undefined}
              >
                <span className={styles.hRailYear}>{y.year}</span>
                {isBreak && <span className={styles.hRailBreakMark} aria-hidden>🔥</span>}
                {i < years.length - 1 && <span className={styles.hRailLine} aria-hidden />}
              </button>
            )
          })}
        </div>
      </nav>

      <div className={styles.shell}>
        <header className={styles.header}>
          <Link href="/recap" className={styles.backLink}>← Recap&apos;lere dön</Link>
          <span className={styles.eyebrow}>Müzikal Yolculuk</span>
          <h1 className={styles.title}>Senin hikâyen</h1>
          <p className={styles.lede}>
            <strong>{formatPlayedAt(arc.firstTrack.playedAt)}</strong> günü{' '}
            <strong>{arc.firstTrack.artist}</strong> — {arc.firstTrack.title} ile başladı.
            O günden bugüne <strong>{nf.format(totalPlays)}</strong> dinleme.
          </p>
        </header>

        {/* ── Sessizlik perdesi: 2018 gibi boş yıllar GİZLENMEZ ────────────────
            Boşluk da hikâyenin parçası. Ama sahte bir recap üretmiyoruz — sadece
            "burada sessizlik vardı" diyoruz. */}
        {years[0] && new Date(arc.firstTrack.playedAt).getFullYear() < years[0].year && (
          <section className={styles.silence} aria-label="Sessizlik">
            <span className={styles.silenceYears}>
              {new Date(arc.firstTrack.playedAt).getFullYear()}–{years[0].year - 1}
            </span>
            <p className={styles.silenceText}>
              Sessizlik. Müzik vardı ama iz bırakmadı — anlatacak kadar değil.
            </p>
          </section>
        )}

        {/* ── Katman 1+2: yıllar, her biri kendi KAPAĞIYLA açılır ──────────── */}
        <ol className={styles.timeline}>
          {years.map((y, i) => {
            const c = palette.get(y.year)!
            const yearCovers = covers[y.year] ?? []
            const narrative = narratives[y.year]
            const prev = years[i - 1] ?? null
            const badges = ritualBadgesByYear[y.year] ?? []
            const vibe = microTitleVibeByYear[y.year] as VibePreset | undefined
            const microTitle = vibe ? MICRO_TITLE_BY_VIBE[vibe] : null
            const microMilestones = buildMicroMilestones(y, prev)
            const isBreakYearOfShift = breakpointYear?.year === y.year

            return (
              <li
                key={y.year}
                className={styles.yearBlock}
                data-year={y.year}
                ref={(el) => registerRef(y.year, el)}
                style={{ '--y-accent': c.accent } as CSSProperties}
              >
                {/* ── Yıl kapağı (spec §1.1) ────────────────────────────────
                    Yıl → ritüel rozeti (varsa, çoklu olabilir) → mikro başlık
                    (varsa). Milestones cevaplanmamışsa mikro başlık gösterilmez —
                    kapak sade kalır, boş alan bırakmaz. */}
                <div className={styles.yearCover}>
                  <div className={styles.yearHead}>
                    <span className={styles.yearNum}>{y.year}</span>
                    <span className={styles.eraTag}>{c.era}</span>
                    {y.isBreakpoint && <span className={styles.breakTag}>Kırılma</span>}
                  </div>

                  {badges.length > 0 && (
                    <div className={styles.ritualBadgeRow}>
                      {badges.map((b) => (
                        <span key={b} className={styles.ritualBadge}>
                          {RITUAL_BADGE_BY_KEY[b as RitualQuestionKey]}
                        </span>
                      ))}
                    </div>
                  )}

                  {microTitle && <p className={styles.microTitle}>{microTitle}</p>}

                  {microMilestones.length > 0 && (
                    <ul className={styles.microMilestones}>
                      {microMilestones.map((m) => (
                        <li key={m} className={styles.microMilestone}>
                          {m}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Bento */}
                <div className={styles.bento}>
                  {/* Dinlediğin Türler — baskın tür hero-vurgulu (2026-07-14 revizyonu) */}
                  <section className={`${styles.cell} ${styles.cellGenre}`}>
                    <span className={styles.cellLabel}>Dinlediğin Türler</span>
                    <p className={styles.genreHero}>{y.genreLabel || '—'}</p>
                    <p className={styles.genreSub}>{nf.format(y.genreVariety)} farklı tür</p>
                    <ul className={styles.bars}>
                      {y.genreBreakdown.map((g, gi) => (
                        <li
                          key={g.label}
                          className={`${styles.barRow} ${gi === 0 ? styles.barRowDominant : ''}`}
                        >
                          <span className={styles.barName}>{g.label}</span>
                          <span className={styles.barTrack}>
                            <span
                              className={styles.barFill}
                              style={{ width: `${Math.max(2, g.share * 100)}%` }}
                            />
                          </span>
                          <span className={styles.barPct}>{pct(g.share)}</span>
                        </li>
                      ))}
                    </ul>
                  </section>

                  {/* Keşif — hikâyenin asıl sinyali */}
                  <section className={`${styles.cell} ${styles.cellDiscovery}`}>
                    <span className={styles.cellLabel}>Keşif</span>
                    <p className={styles.bigNum}>{pct(y.discoveryRate)}</p>
                    <p className={styles.cellBody}>
                      Bu yıl dinlediğin <strong>{nf.format(y.artistCount)}</strong> sanatçının{' '}
                      <strong>{nf.format(y.newArtistCount)}</strong> tanesi senin için yeniydi.
                    </p>
                    {prev && (
                      <p className={styles.delta}>
                        {y.discoveryRate < prev.discoveryRate ? '↓' : '↑'}{' '}
                        geçen yıl {pct(prev.discoveryRate)}
                      </p>
                    )}
                  </section>

                  {/* Dinleme — tekrar oranı kaldırıldı, somut sayılar eklendi */}
                  <section className={`${styles.cell} ${styles.cellVolume}`}>
                    <span className={styles.cellLabel}>Dinleme</span>
                    <p className={styles.bigNum}>{nf.format(y.playCount)}</p>
                    <p className={styles.cellBody}>
                      {nf.format(y.trackCount)} farklı şarkı · {nf.format(y.artistCount)} farklı sanatçı
                    </p>
                  </section>

                  {/* O yılın yüzleri — Yılın Şarkısı buraya taşındı: üstte top-3
                      podyum (ortada #1 büyük, yanlarda #2/#3), altta kalan şarkılar
                      endless-loop şeritte akar (2026-07-14, plan §5.4). */}
                  {yearCovers.length > 0 && (
                    <section className={`${styles.cell} ${styles.cellMosaic}`}>
                      <span className={styles.cellLabel}>O yılın yüzleri</span>

                      {yearCovers.length >= 3 && (
                        <div className={styles.podium}>
                          <div className={styles.podiumSide}>
                            <CoverArt
                              kind="track"
                              id={yearCovers[1]!.trackId}
                              size={96}
                              alt={`${yearCovers[1]!.artist} — ${yearCovers[1]!.title}`}
                              className={styles.podiumCoverSide}
                              fallback={<Music size={14} aria-hidden />}
                            />
                            <span className={styles.podiumRank}>#2</span>
                            <span className={styles.podiumTitle}>{yearCovers[1]!.title}</span>
                            <span className={styles.podiumArtist}>{yearCovers[1]!.artist}</span>
                          </div>
                          <div className={styles.podiumCenter}>
                            <CoverArt
                              kind="track"
                              id={yearCovers[0]!.trackId}
                              size={140}
                              alt={`${yearCovers[0]!.artist} — ${yearCovers[0]!.title}`}
                              className={styles.podiumCoverCenter}
                              fallback={<Music size={18} aria-hidden />}
                            />
                            <span className={styles.podiumRankCenter}>#1</span>
                            <span className={styles.podiumTitleCenter}>{yearCovers[0]!.title}</span>
                            <span className={styles.podiumArtist}>{yearCovers[0]!.artist}</span>
                          </div>
                          <div className={styles.podiumSide}>
                            <CoverArt
                              kind="track"
                              id={yearCovers[2]!.trackId}
                              size={96}
                              alt={`${yearCovers[2]!.artist} — ${yearCovers[2]!.title}`}
                              className={styles.podiumCoverSide}
                              fallback={<Music size={14} aria-hidden />}
                            />
                            <span className={styles.podiumRank}>#3</span>
                            <span className={styles.podiumTitle}>{yearCovers[2]!.title}</span>
                            <span className={styles.podiumArtist}>{yearCovers[2]!.artist}</span>
                          </div>
                        </div>
                      )}

                      {yearCovers.length > 3 && (
                        <div className={styles.mosaicMarqueeWrap}>
                          <Marquee
                            items={yearCovers.slice(3).map((cv) => (
                              <CoverArt
                                key={cv.trackId}
                                kind="track"
                                id={cv.trackId}
                                size={72}
                                alt={`${cv.artist} — ${cv.title}`}
                                className={styles.mosaicCover}
                                fallback={<Music size={14} aria-hidden />}
                              />
                            ))}
                            keyOf={(i) => `${yearCovers.slice(3)[i % yearCovers.slice(3).length]!.trackId}-${i}`}
                            ariaLabel={`${y.year} yılından diğer şarkılar`}
                            durationS={28}
                          />
                        </div>
                      )}
                    </section>
                  )}

                  {/* Anlatı — anketten üretilir, veri iddiası YOK.
                      Başlık kaldırıldı (Efendim, 2026-07-13): üstte zaten devasa
                      yıl sayısı var, "O Yıl" onun tekrarı gibi duruyordu. */}
                  {narrative && (
                    <section className={`${styles.cell} ${styles.cellNarrative}`}>
                      <span className="sr-only">{y.year} yılı üzerine</span>
                      <p className={styles.narrative}>{narrative}</p>
                    </section>
                  )}
                </div>

                {/* ── Kırılma geçiş işareti (spec §1.7) — kartın kendisi altta
                    ayrıca duruyor, burada timeline üzerinde bir "iz" bırakılır. ── */}
                {isBreakYearOfShift && prevOfBreak && (
                  <div className={styles.shiftMarker} aria-hidden="true">
                    <span className={styles.shiftMarkerLine} />
                    <span className={styles.shiftMarkerLabel}>🔥 Burada bir şey değişti</span>
                    <span className={styles.shiftMarkerLine} />
                  </div>
                )}
              </li>
            )
          })}
        </ol>

        {/* ── Katman 3: kırılma hero'su ───────────────────────────────────────
            Tek bir tane, çünkü gerçekten bir tane var. "Her yıl kırılma" demek,
            hiçbir yıl kırılma değil demektir. */}
        {breakpointYear && prevOfBreak && (
          <section className={styles.shift} aria-label="En büyük kırılma">
            <span className={styles.shiftEyebrow}>En büyük kırılma</span>
            <div className={styles.shiftPair}>
              <div className={styles.shiftSide}>
                <span className={styles.shiftYear}>{prevOfBreak.year}</span>
                <span className={styles.shiftGenre}>{prevOfBreak.genreLabel}</span>
              </div>
              <span className={styles.shiftArrow} aria-hidden>→</span>
              <div className={styles.shiftSide}>
                <span className={styles.shiftYear}>{breakpointYear.year}</span>
                <span className={styles.shiftGenre}>{breakpointYear.genreLabel}</span>
              </div>
            </div>
            <dl className={styles.shiftStats}>
              <div>
                <dt>Keşif</dt>
                <dd>{pct(prevOfBreak.discoveryRate)} → {pct(breakpointYear.discoveryRate)}</dd>
              </div>
              <div>
                <dt>Dinleme</dt>
                <dd>{nf.format(prevOfBreak.playCount)} → {nf.format(breakpointYear.playCount)}</dd>
              </div>
            </dl>
          </section>
        )}

        {/* Bugün — her zaman en son dinlenen şarkı, kapak görseliyle (2026-07-14). */}
        <section className={styles.today} aria-label="Bugün">
          <span className={styles.cellLabel}>Bugün</span>
          <div className={styles.todayRow}>
            {arc.lastTrack.trackId && (
              <CoverArt
                kind="track"
                id={arc.lastTrack.trackId}
                size={56}
                alt={`${arc.lastTrack.artist} — ${arc.lastTrack.title}`}
                className={styles.todayCover}
                fallback={<Music size={16} aria-hidden />}
              />
            )}
            <div>
              <p className={styles.todayTrack}>{arc.lastTrack.title}</p>
              <p className={styles.todayArtist}>
                {arc.lastTrack.artist}
                {arc.lastTrack.playedAt ? ` · ${formatPlayedAt(arc.lastTrack.playedAt)}` : ''}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* ── Milestones bottom sheet (spec §1.4) — bir yıla timeline'da ilk kez
          girildiğinde, cevaplanmamışsa açılır. Cevaplanınca bir daha çıkmaz. ── */}
      <AnimatePresence>
        {surveySheetYear !== null && (
          <motion.div
            className={styles.sheetOverlay}
            initial={reduced ? undefined : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? undefined : { opacity: 0 }}
            onClick={() => setSurveySheetYear(null)}
          >
            <motion.div
              className={styles.sheetPanel}
              initial={reduced ? undefined : { y: '100%' }}
              animate={{ y: 0 }}
              exit={reduced ? undefined : { y: '100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 34 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className={styles.sheetClose}
                onClick={() => setSurveySheetYear(null)}
                aria-label="Kapat"
              >
                ✕
              </button>
              <MilestonesSurvey
                year={surveySheetYear}
                periodLabel={String(surveySheetYear)}
                index={0}
                total={1}
                onComplete={() => {
                  setAnsweredYears((prev) => new Set(prev).add(surveySheetYear))
                  setTimeout(() => setSurveySheetYear(null), 900)
                }}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
