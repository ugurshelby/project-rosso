'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { motion } from 'motion/react'
import { Music } from 'lucide-react'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { CoverArt, sizedUrl } from '@/components/media/cover-art'
import { Marquee } from '@/components/media/marquee'
import { formatMinutes } from '@/components/catalog/listening-stats'
import {
  getJourneyYearColors,
  blendJourneyYearColors,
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
import { journeyColorIndexFromSections } from '@/lib/journey/scroll-gradient'
import { buildMicroMilestones, computeJourneyPeaks } from '@/lib/journey/covers'
import { displayTrackTitle } from '@/lib/journey/display-title'
import type { JourneyArc, JourneyCover, JourneyYear } from '@/lib/journey/read'
import type { VibeCardId } from '@/lib/vibe-cards/data'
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
}

function pct(v: number): string {
  return `${Math.round(v * 100)}%`
}

/** Küçük tür payları bar'da kaybolmasın — sqrt easing ile görsel ölçek. */
function barVisualWidth(share: number, maxShare: number): number {
  const MIN = 16
  const MAX = 100
  if (maxShare <= 0 || share <= 0) return MIN
  const ratio = Math.min(1, share / maxShare)
  const eased = ratio * 0.45 + Math.sqrt(ratio) * 0.55
  return Math.round(MIN + eased * (MAX - MIN))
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

export function JourneyView({
  arc,
  years,
  covers,
  vibeCardId,
  userId,
}: JourneyViewProps) {
  const reduced = usePrefersReducedMotion()
  const [activeYear, setActiveYear] = useState<number>(years[0]?.year ?? 0)
  const [scrollColors, setScrollColors] = useState(() =>
    getJourneyYearColors(0, years.length || 1),
  )
  const sectionRefs = useRef(new Map<number, HTMLElement>())
  const rafRef = useRef(0)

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
  }, [years, paletteArray, reduced])

  const breakpointYear = years.find((y) => y.isBreakpoint) ?? null
  const prevOfBreak = breakpointYear
    ? years[years.findIndex((y) => y.year === breakpointYear.year) - 1] ?? null
    : null
  const prevBreakPalette = prevOfBreak ? palette.get(prevOfBreak.year)! : null
  const breakPalette = breakpointYear ? palette.get(breakpointYear.year)! : null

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

  return (
    <div
      className={styles.page}
      style={
        {
          '--j-from': scrollColors.from,
          '--j-to': scrollColors.to,
          '--j-accent': scrollColors.accent,
          '--j-accent-fg': scrollColors.accentFg,
        } as CSSProperties
      }
    >
      {/* Akan arka plan — aktif yılın rengine yumuşak geçer */}
      <div className={styles.bg} aria-hidden />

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

      <div className={styles.shell}>
        {/* ── Katman 1+2: yıllar, her biri kendi KAPAĞIYLA açılır ──────────── */}
        <ol className={styles.timeline}>
          {years.map((y, i) => {
            const c = palette.get(y.year)!
            const yearCovers = covers[y.year] ?? []
            const prev = years[i - 1] ?? null
            const microMilestones = buildMicroMilestones(y, peaks)
            const isBreakYearOfShift = breakpointYear?.year === y.year
            /* O yılın manşeti ve kompozisyon ağırlığı (bkz. yil-sahnesi.ts). */
            const sahne = sahneler.get(y.year)!

            /*
             * Yıl etiketi — sahneyle ÇELİŞİYORSA gösterilmez (2026-08-25).
             *
             * Ölçüldü: 2021'de sahne `sakin` iken etiket "Keşif Patlaması"
             * diyordu; 2026'da sahne `dagilma` iken etiket "Sadakat Dönemi".
             * Üstelik 2020 ve 2021 aynı etiketi taşıyordu.
             *
             * Sebep iki bağımsız sınıflandırıcı: etiket SABİT eşik kullanıyor
             * (`palette.ts`), sahne ise kullanıcının kendi zirvesine göre
             * KIYAS yapıyor. Aynı yıla iki farklı ad veriyorlardı.
             *
             * Yanlış bir cümle söylemektense hiçbir şey söylememek yeğdir
             * (recap-journey-design.md §6 — "boşluk konuşur").
             */
            const hamEtiket = eraLabelFromYear(y, peaks.plays)
            const eraLabel = etiketSahneyleCelisiyorMu(hamEtiket, sahne.tur) ? '' : hamEtiket

            return (
              <li
                key={y.year}
                className={styles.yearBlock}
                data-year={y.year}
                data-sahne={sahne.tur}
                ref={(el) => registerRef(y.year, el)}
                style={
                  {
                    '--y-accent': c.accent,
                    '--y-from': c.from,
                    '--y-to': c.to,
                    /* Yılın kendi ışık geometrisi — dağınıklık açıyı,
                       keşif ışığın yatay konumunu belirler. İki yıl
                       asla aynı ışık altında durmaz. */
                    '--y-angle': `${characterAngle(y.genreVariety / uclar.enYuksekCesitlilik)}deg`,
                    '--y-focus-x': `${characterFocusX(y.discoveryRate)}%`,
                    /* Manşet ölçeği — sahne ağırlığından. Zirve yıl dev,
                       sakin yıl sessiz (apple-design §15: büyüdükçe
                       tracking negatife, leading sıkıya gider). */
                    '--y-manset': `${mansetOlcegi(sahne.agirlik)}rem`,
                  } as CSSProperties
                }
              >
                {/* ── Yıl kapağı (spec §1.1) ────────────────────────────────
                    Yıl → ritüel rozeti (varsa, çoklu olabilir) → mikro başlık
                    (varsa). Milestones cevaplanmamışsa mikro başlık gösterilmez —
                    kapak sade kalır, boş alan bırakmaz. */}
                <motion.div
                  className={styles.yearCover}
                  initial={reduced ? false : { opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-15% 0px' }}
                  transition={
                    springFor(!!reduced)
                  }
                >
                  <header className={styles.yearHead}>
                    <span className={styles.yearNum}>{y.year}</span>
                    {eraLabel ? (
                      <div className={styles.yearMeta}>
                        <p className={styles.yearChapter}>{formatEraChapter(eraLabel)}</p>
                      </div>
                    ) : null}
                  </header>

                  {/* ── MANŞET (2026-08-13) ────────────────────────────────
                      Efendim: *"ben kullanıcı olarak baktığımda 'bu yıl şu
                      kadar dinlemişim' diyorum ama tasarım bunu bana iyi
                      göstermiyor."*

                      O yılın en ayırt edici sinyali burada DEV basılır.
                      Boyut sabit değil — sahne ağırlığından geliyor
                      (`--y-manset`), yani zirve yıl büyük, sakin yıl
                      sessiz. Bir yolculuk filminin geniş açı ↔ yakın plan
                      farkı bu.

                      `aria-hidden` DEĞİL: bu sayfadaki en önemli bilgi.
                      Ekran okuyucu için etiket+değer birlikte okunur. */}
                  <p className={styles.manset}>
                    <span className={styles.mansetDeger}>
                      {/* `%` rakamdan küçük basılır — tipografik hiyerarşi.
                          Canlı kontrolde yüzde işareti 95 kadar büyüktü ve
                          rakamın önünde duvar gibi duruyordu. */}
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

                {/* Bento */}
                <div className={styles.bento}>
                  {/* Dinlediğin Türler — baskın tür hero-vurgulu (2026-07-14 revizyonu) */}
                  <section className={`${styles.cell} ${styles.cellCore} ${styles.cellGenre}`}>
                    <span className={styles.cellLabel}>Genres you listened to</span>
                    <p className={styles.genreHero}>{y.genreLabel || '—'}</p>
                    <p className={styles.genreSub}>{nf.format(y.genreVariety)} farklı tür</p>
                    <ul className={styles.bars}>
                      {y.genreBreakdown.map((g, gi) => {
                        const topShare = y.genreBreakdown[0]?.share ?? 1
                        return (
                        <li
                          key={g.label}
                          className={`${styles.barRow} ${gi === 0 ? styles.barRowDominant : ''}`}
                        >
                          <span className={styles.barName}>{g.label}</span>
                          <span className={styles.barTrack}>
                            <span
                              className={styles.barFill}
                              style={{ width: `${barVisualWidth(g.share, topShare)}%` }}
                            />
                          </span>
                          <span className={styles.barPct}>{pct(g.share)}</span>
                        </li>
                        )
                      })}
                    </ul>
                  </section>

                  {/* Keşif — hikâyenin asıl sinyali */}
                  <section className={`${styles.cell} ${styles.cellCore} ${styles.cellDiscovery}`}>
                    <span className={styles.cellLabel}>Discovery</span>
                    <p className={styles.bigNum}>{pct(y.discoveryRate)}</p>
                    <ul className={styles.signalStats}>
                      <li className={styles.signalStat}>
                        <span className={styles.signalStatNum}>{nf.format(y.newArtistCount)}</span>
                        <span className={styles.signalStatLabel}>new artists</span>
                      </li>
                      <li className={styles.signalStat}>
                        <span className={styles.signalStatNum}>{nf.format(y.artistCount)}</span>
                        <span className={styles.signalStatLabel}>total artists</span>
                      </li>
                    </ul>
                    {prev ? (
                      /*
                       * 🔴 Ok, GÖSTERİLEN değerlere bakar — ham orana değil.
                       *
                       * Ölçüldü (2026-08-25, journey turu): 2023 kartında
                       * "56%" ve altında "↓ geçen yıl 56%" yan yana duruyordu.
                       * Ham oranlar farklıydı (0,5649 ↔ 0,5551) ama ekranda
                       * ikisi de %56'ya yuvarlanıyordu. Kullanıcı aynı iki
                       * sayı arasında bir "düşüş" oku görüyordu.
                       *
                       * Kural: karşılaştırma, kullanıcının GÖRDÜĞÜ sayı
                       * üzerinden yapılır. Yuvarlama sonrası eşitlerse
                       * yön iddia edilmez — "aynı" denir.
                       */
                      (() => {
                        const simdi = pct(y.discoveryRate)
                        const onceki = pct(prev.discoveryRate)
                        if (simdi === onceki) {
                          return <p className={styles.delta}>geçen yılla aynı — {onceki}</p>
                        }
                        const yon = y.discoveryRate < prev.discoveryRate ? '↓' : '↑'
                        return (
                          <p className={styles.delta}>
                            {yon} last year {onceki}
                          </p>
                        )
                      })()
                    ) : null}
                  </section>

                  <section className={`${styles.cell} ${styles.cellCore} ${styles.cellVolume}`}>
                    <span className={styles.cellLabel}>Listening</span>
                    <p className={styles.bigNum}>
                      {nf.format(y.playCount)}
                      <span className={styles.bigNumUnit}> plays</span>
                    </p>
                    <ul className={styles.signalStats}>
                      <li className={styles.signalStat}>
                        <span className={styles.signalStatNum}>{formatMinutes(y.totalMinutes)}</span>
                        <span className={styles.signalStatLabel}>time</span>
                      </li>
                      <li className={styles.signalStat}>
                        <span className={styles.signalStatNum}>{nf.format(y.trackCount)}</span>
                        <span className={styles.signalStatLabel}>tracks</span>
                      </li>
                      <li className={styles.signalStat}>
                        <span className={styles.signalStatNum}>{nf.format(y.artistCount)}</span>
                        <span className={styles.signalStatLabel}>artist</span>
                      </li>
                    </ul>
                  </section>

                  {/* O yılın yüzleri — Yılın Şarkısı buraya taşındı: üstte top-3
                      podyum (ortada #1 büyük, yanlarda #2/#3), altta kalan şarkılar
                      endless-loop şeritte akar (2026-07-14, plan §5.4). */}
                  {yearCovers.length > 0 && (
                    <section className={`${styles.cell} ${styles.cellMosaic}`}>
                      <span className={styles.cellLabel}>Faces of that year</span>

                      {yearCovers.length >= 3 && (
                        <div className={styles.podium}>
                          <div className={`${styles.podiumSlot} ${styles.podiumSide}`}>
                            {/* Kapaklar artık şarkı detayına gider (2026-08-14, Ş-21):
                                dashboard'da aynı kapaklar tıklanabilirken Journey'de
                                ölüydüler — kullanıcı gördüğü şarkının detayına geçemiyordu. */}
                            <Link
                              href={`/track/${yearCovers[1]!.trackId}`}
                              className={styles.podiumArtWrap}
                              aria-label={`${yearCovers[1]!.title} — ${yearCovers[1]!.artist}`}
                            >
                              <CoverArt
                                kind="track"
                                id={yearCovers[1]!.trackId}
                                src={yearCovers[1]!.imageUrl ? sizedUrl(yearCovers[1]!.imageUrl, 128) : null}
                                size={128}
                                alt={`${yearCovers[1]!.artist} — ${yearCovers[1]!.title}`}
                                className={styles.podiumCoverFill}
                                fallback={<Music size={14} aria-hidden />}
                              />
                            </Link>
                            <span className={styles.podiumRank}>#2</span>
                            <span className={styles.podiumTitle} title={yearCovers[1]!.title}>
                              {displayTrackTitle(yearCovers[1]!.title)}
                            </span>
                            <span className={styles.podiumArtist}>{yearCovers[1]!.artist}</span>
                          </div>
                          <div className={`${styles.podiumSlot} ${styles.podiumCenter}`}>
                            <Link
                              href={`/track/${yearCovers[0]!.trackId}`}
                              className={styles.podiumArtWrap}
                              aria-label={`${yearCovers[0]!.title} — ${yearCovers[0]!.artist}`}
                            >
                              <CoverArt
                                kind="track"
                                id={yearCovers[0]!.trackId}
                                src={yearCovers[0]!.imageUrl ? sizedUrl(yearCovers[0]!.imageUrl, 180) : null}
                                size={180}
                                alt={`${yearCovers[0]!.artist} — ${yearCovers[0]!.title}`}
                                className={styles.podiumCoverFill}
                                fallback={<Music size={18} aria-hidden />}
                              />
                            </Link>
                            <span className={`${styles.podiumRank} ${styles.podiumRankCenter}`}>#1</span>
                            <span className={styles.podiumTitleCenter} title={yearCovers[0]!.title}>
                              {displayTrackTitle(yearCovers[0]!.title)}
                            </span>
                            <span className={styles.podiumArtist}>{yearCovers[0]!.artist}</span>
                          </div>
                          <div className={`${styles.podiumSlot} ${styles.podiumSide}`}>
                            <Link
                              href={`/track/${yearCovers[2]!.trackId}`}
                              className={styles.podiumArtWrap}
                              aria-label={`${yearCovers[2]!.title} — ${yearCovers[2]!.artist}`}
                            >
                              <CoverArt
                                kind="track"
                                id={yearCovers[2]!.trackId}
                                src={yearCovers[2]!.imageUrl ? sizedUrl(yearCovers[2]!.imageUrl, 128) : null}
                                size={128}
                                alt={`${yearCovers[2]!.artist} — ${yearCovers[2]!.title}`}
                                className={styles.podiumCoverFill}
                                fallback={<Music size={14} aria-hidden />}
                              />
                            </Link>
                            <span className={styles.podiumRank}>#3</span>
                            <span className={styles.podiumTitle} title={yearCovers[2]!.title}>
                              {displayTrackTitle(yearCovers[2]!.title)}
                            </span>
                            <span className={styles.podiumArtist}>{yearCovers[2]!.artist}</span>
                          </div>
                        </div>
                      )}

                      {yearCovers.length > 3 && (
                        <div className={styles.mosaicMarqueeWrap}>
                          <Marquee
                            items={yearCovers.slice(3).map((cv) => (
                              <Link
                                key={cv.trackId}
                                href={`/track/${cv.trackId}`}
                                aria-label={`${cv.title} — ${cv.artist}`}
                              >
                                <CoverArt
                                  kind="track"
                                  id={cv.trackId}
                                  src={cv.imageUrl ? sizedUrl(cv.imageUrl, 72) : null}
                                  size={72}
                                  alt={`${cv.artist} — ${cv.title}`}
                                  className={styles.mosaicCover}
                                  fallback={<Music size={14} aria-hidden />}
                                />
                              </Link>
                            ))}
                            keyOf={(i) => `${yearCovers.slice(3)[i % yearCovers.slice(3).length]!.trackId}-${i}`}
                            ariaLabel={`${y.year} yılından diğer şarkılar`}
                            durationS={28}
                          />
                        </div>
                      )}
                    </section>
                  )}

                </div>

                {/* ── Kırılma geçiş işareti (spec §1.7) — kartın kendisi altta
                    ayrıca duruyor, burada timeline üzerinde bir "iz" bırakılır. ── */}
                {isBreakYearOfShift && prevOfBreak && (
                  <div className={styles.shiftMarker} aria-hidden="true">
                    <span className={styles.shiftMarkerRail} />
                    <div className={styles.shiftMarkerPlaque}>
                      <span className={styles.shiftMarkerEyebrow}>A trace of the break</span>
                      <p className={styles.shiftMarkerChapter}>Something changed here</p>
                    </div>
                    <span className={styles.shiftMarkerRail} />
                  </div>
                )}
              </li>
            )
          })}
        </ol>

        {/* ── Katman 3: kırılma hero'su ───────────────────────────────────────
            Tek bir tane, çünkü gerçekten bir tane var. "Her yıl kırılma" demek,
            hiçbir yıl kırılma değil demektir. */}
        {breakpointYear && prevOfBreak && prevBreakPalette && breakPalette && (
          <section
            className={styles.shift}
            aria-label="The biggest break"
            style={
              {
                '--shift-from-accent': prevBreakPalette.accent,
                '--shift-to-accent': breakPalette.accent,
              } as CSSProperties
            }
          >
            <header className={styles.shiftHead}>
              <span className={styles.shiftEyebrow}>The biggest break</span>
              <p className={styles.shiftChapter}>
                {prevOfBreak.genreLabel}
                <span className={styles.shiftChapterArrow} aria-hidden>
                  →
                </span>
                {breakpointYear.genreLabel}
              </p>
            </header>

            <div className={styles.shiftDiptych}>
              <div className={styles.shiftPanel}>
                <span className={styles.shiftPanelLabel}>Before</span>
                <span className={styles.shiftPanelYear}>{prevOfBreak.year}</span>
                <span className={styles.shiftPanelGenre}>{prevOfBreak.genreLabel}</span>
              </div>
              <div className={styles.shiftFault} aria-hidden>
                <span className={styles.shiftFaultCore} />
              </div>
              <div className={`${styles.shiftPanel} ${styles.shiftPanelAfter}`}>
                <span className={styles.shiftPanelLabel}>Sonra</span>
                <span className={styles.shiftPanelYear}>{breakpointYear.year}</span>
                <span className={styles.shiftPanelGenre}>{breakpointYear.genreLabel}</span>
              </div>
            </div>

            <ul className={styles.shiftSignals}>
              <li className={styles.shiftSignal}>
                <span className={styles.shiftSignalLabel}>Discovery</span>
                <span className={styles.shiftSignalValue}>
                  <span>{pct(prevOfBreak.discoveryRate)}</span>
                  <span className={styles.shiftSignalArrow} aria-hidden>
                    →
                  </span>
                  <span>{pct(breakpointYear.discoveryRate)}</span>
                </span>
              </li>
              <li className={styles.shiftSignal}>
                <span className={styles.shiftSignalLabel}>Listening</span>
                <span className={styles.shiftSignalValue}>
                  <span>{nf.format(prevOfBreak.playCount)}</span>
                  <span className={styles.shiftSignalArrow} aria-hidden>
                    →
                  </span>
                  <span>{nf.format(breakpointYear.playCount)}</span>
                </span>
              </li>
            </ul>
          </section>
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

          {/* A6 — araba dinlemesi (plan P3: "ayrı ekran YOK, tek satır").
              ⚠ Bu katmanda YORUM CÜMLESİ yasak (recap-journey-design.md §Kalıcı
              felsefe): "Şimdiye dek arabada X saat müzik dinledin" bir anlatı
              cümlesidir ve buraya giremez. Aynı veri ÖLÇÜM olarak sunuluyor —
              etiket + sayı, tıpkı "14 gün üst üste" rozeti gibi.
              Seans yoksa `car` null gelir ve satır hiç basılmaz. */}
          {arc.car && (
            <dl className={styles.carStrip}>
              <div className={styles.carItem}>
                <dt className={styles.carLabel}>Arabada</dt>
                <dd className={styles.carValue}>
                  {nf.format(Math.round(arc.car.hours))} <span className={styles.carUnit}>saat</span>
                </dd>
              </div>
              <div className={styles.carItem}>
                <dt className={styles.carLabel}>Yolculuk</dt>
                <dd className={styles.carValue}>
                  {nf.format(arc.car.sessions)} <span className={styles.carUnit}>seans</span>
                </dd>
              </div>
            </dl>
          )}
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
      </div>

    </div>
  )
}
