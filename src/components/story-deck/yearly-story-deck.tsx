'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { Maximize2, Minimize2, Share2, X } from 'lucide-react'
import Link from 'next/link'
import type { Recap } from '@/lib/recap/read'
import type { VibeCardId } from '@/lib/vibe-cards/data'
import { resolveGenreGradient } from '@/lib/genre/genre-palettes'
import { useToast } from '@/components/ui/toast'
import { useSidebar } from '@/lib/sidebar-context'
import {
  pickSignatureMoment,
  computePersonalityTags,
  buildListeningJourneySegments,
  describeListeningJourney,
  buildYearStory,
  buildOneSentenceSummary,
  secondDominantGenre,
} from '@/lib/recap/yearly-narratives'
import { HeroCard } from './yearly/hero-card'
import { YearStoryCard } from './yearly/year-story-card'
import { ListeningJourneyCard } from './yearly/listening-journey-card'
import { TopSongsCard } from './yearly/top-songs-card'
import { TopArtistsCard } from './yearly/top-artists-card'
import { GenreIdentityCard } from './cards/genre-identity-card'
import { PeakMomentsCard } from './yearly/peak-moments-card'
import { DiscoveryCard } from './yearly/discovery-card'
import { PersonalityCard } from './yearly/personality-card'
import { SignatureMomentCard } from './yearly/signature-moment-card'
import { OneSentenceCard } from './yearly/one-sentence-card'
import { YearlyClosingCard } from './yearly/yearly-closing-card'
import { Filmstrip } from './filmstrip'
import styles from './story-deck.module.css'

const CARD_LABELS = [
  'Hero', 'Hikâye', 'Yolculuk', 'Şarkılar', 'Sanatçılar', 'Tür',
  'Zirve', 'Keşif', 'Kişilik', 'İmza Anı', 'Tek Cümle', 'Kapanış',
]

interface YearlyStoryDeckProps {
  recap: Recap
  exitHref?: string
  vibeCardId: VibeCardId
}

/**
 * Yıllık Recap v2 — 11 kart (v1 kapsamı, spec: yillik-recap-14-kart-spec.md §G).
 * Aylık StoryDeck'ten AYRI orkestratör — aylık deck'e dokunmaz. Aynı navigasyon/
 * tam ekran/story-bar mimarisini paylaşır (kod tekrarı bilinçli — iki deck'in
 * kart sayısı/tipi kalıcı olarak farklı, tek bileşende dallanma karmaşıklaştırırdı).
 *
 * Seasons of Your Music + Evergreen v1.1'e ertelendi (Efendim kararı, kademeli faz).
 */
export function YearlyStoryDeck({ recap, exitHref = '/recap', vibeCardId }: YearlyStoryDeckProps) {
  const reduced = useReducedMotion()
  const [cardIndex, setCardIndex] = useState(0)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const deckRef = useRef<HTMLDivElement>(null)
  const { collapsed } = useSidebar()
  const { payload, period_label: periodLabel } = recap
  const extras = payload.year_extras

  const fusionTitle = payload.persona?.fusion_title ?? `${periodLabel} Özeti`
  const frameSentence = payload.persona?.frame_sentence ?? `${payload.total_minutes} dakika müzik.`

  const total = 11

  const genreForCard = useCallback(
    (i: number): string | null => {
      const dist = payload.genre_distribution
      if (dist.length === 0) return null
      return dist[i % dist.length]!.genre
    },
    [payload.genre_distribution],
  )

  // Türetilmiş anlatılar — TS tarafı deterministik motorlar (yearly-narratives.ts).
  const derived = useMemo(() => {
    const segments = extras?.monthly_genres ? buildListeningJourneySegments(extras.monthly_genres) : []
    const journeySummary = describeListeningJourney(segments)
    const yearStory = buildYearStory({
      personality: extras?.personality ?? null,
      segments,
      discovery: extras?.discovery ?? null,
    })
    const personalityTags = extras?.personality ? computePersonalityTags(extras.personality) : []
    const signatureMoment = extras?.signature_candidates ? pickSignatureMoment(extras.signature_candidates) : null
    const oneSentence = buildOneSentenceSummary({
      dominantGenre: payload.genre_distribution[0]?.genre ?? null,
      secondGenre: secondDominantGenre(payload.genre_distribution),
      isNightOwl: extras?.personality?.is_night_owl ?? null,
      explorationRate: extras?.personality?.exploration_rate ?? null,
      topArtist: payload.top_artists[0]?.name ?? null,
      seed: periodLabel.length,
    })
    return { segments, journeySummary, yearStory, personalityTags, signatureMoment, oneSentence }
  }, [extras, payload.genre_distribution, payload.top_artists, periodLabel])

  const cards = useMemo(
    () => [
      <HeroCard
        key="hero"
        periodLabel={periodLabel}
        fusionTitle={fusionTitle}
        frameSentence={frameSentence}
        identityWords={payload.persona?.identity_words ?? []}
        vibeCardId={vibeCardId}
        index={0}
        total={total}
      />,
      <YearStoryCard key="year-story" periodLabel={periodLabel} story={derived.yearStory} index={1} total={total} />,
      <ListeningJourneyCard
        key="journey"
        periodLabel={periodLabel}
        segments={derived.segments}
        summarySentence={derived.journeySummary}
        index={2}
        total={total}
      />,
      <TopSongsCard
        key="top-songs"
        periodLabel={periodLabel}
        topTracks={payload.top_tracks}
        dominantGenre={genreForCard(3)}
        index={3}
        total={total}
      />,
      <TopArtistsCard
        key="top-artists"
        periodLabel={periodLabel}
        topArtists={payload.top_artists}
        dominantGenre={genreForCard(4)}
        index={4}
        total={total}
      />,
      <GenreIdentityCard
        key="genre"
        periodLabel={periodLabel}
        genreDistribution={payload.genre_distribution}
        dominantShare={payload.dominant_genre_share}
        dominantGenre={genreForCard(5)}
        staticArtFile="statue-rainbow-prism"
        index={5}
        total={total}
      />,
      <PeakMomentsCard key="peak" periodLabel={periodLabel} peakDay={extras?.peak_day ?? null} index={6} total={total} />,
      <DiscoveryCard key="discovery" periodLabel={periodLabel} discovery={extras?.discovery ?? null} index={7} total={total} />,
      <PersonalityCard
        key="personality"
        periodLabel={periodLabel}
        tags={derived.personalityTags}
        index={8}
        total={total}
      />,
      <SignatureMomentCard
        key="signature"
        periodLabel={periodLabel}
        moment={derived.signatureMoment}
        index={9}
        total={total}
      />,
      <OneSentenceCard key="one-sentence" periodLabel={periodLabel} sentence={derived.oneSentence} index={10} total={total} />,
    ],
    [periodLabel, fusionTitle, frameSentence, vibeCardId, payload, genreForCard, extras, derived],
  )

  // Closing 12. kart — spec'te 14 numarası ama v1'de 11. sırada (Seasons+Evergreen
  // v1.1'e ertelendiği için array kısaldı, closing hep son kart olarak kalır).
  const allCards = useMemo(
    () => [
      ...cards,
      <YearlyClosingCard
        key="closing"
        periodLabel={periodLabel}
        totalMinutes={payload.total_minutes}
        trackCount={payload.track_count}
        artistCount={payload.artist_count}
        genreCount={payload.genre_distribution.length}
        index={11}
        total={12}
      />,
    ],
    [cards, periodLabel, payload],
  )

  const closingCardIndex = allCards.length - 1
  const { toast } = useToast()
  const ambient = useMemo(() => {
    const dist = payload.genre_distribution
    if (dist.length === 0) return { from: '#1B3A6B', to: '#060C14' }
    const g = resolveGenreGradient(dist[cardIndex % dist.length]!.genre)
    return { from: g.colorBottom, to: g.colorTop }
  }, [cardIndex, payload.genre_distribution])

  const goNext = useCallback(() => setCardIndex((i) => Math.min(i + 1, allCards.length - 1)), [allCards.length])
  const goPrev = useCallback(() => setCardIndex((i) => Math.max(i - 1, 0)), [])

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      void deckRef.current?.requestFullscreen().catch(() => {
        toast('error', 'Tam ekran desteklenmiyor.')
      })
    } else {
      void document.exitFullscreen()
    }
  }, [toast])

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  // Deck açıkken sayfa scroll'u kapalı — tam ekran odak deneyimi (2026-07-15).
  useEffect(() => {
    document.body.classList.add('recap-deck-open')
    return () => document.body.classList.remove('recap-deck-open')
  }, [])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault()
        toggleFullscreen()
      } else if (e.key === 'ArrowRight') {
        goNext()
      } else if (e.key === 'ArrowLeft') {
        goPrev()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [toggleFullscreen, goNext, goPrev])

  const markedRef = useRef(false)
  useEffect(() => {
    if (cardIndex !== closingCardIndex || markedRef.current) return
    markedRef.current = true
    fetch('/api/recap/viewed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recapId: recap.id }),
    }).catch(() => {
      markedRef.current = false
    })
  }, [cardIndex, closingCardIndex, recap.id])

  return (
    <div
      ref={deckRef}
      className={`${styles.deckWrap} ${isFullscreen ? styles.deckWrapFullscreen : ''}`}
      style={{
        '--ambient-from': ambient.from,
        '--ambient-to': ambient.to,
        '--sidebar-w': collapsed ? '60px' : '220px',
      } as CSSProperties}
    >
      <div className={styles.ambientBg} aria-hidden="true" />

      <div className={styles.deckTopBar}>
        <button
          type="button"
          className={styles.deckIconBtn}
          onClick={() => toast('info', 'Paylaşım çok yakında geliyor.')}
          aria-label="Recap'i paylaş"
        >
          <Share2 size={16} strokeWidth={1.75} aria-hidden />
        </button>
        <button
          type="button"
          className={styles.deckIconBtn}
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? 'Tam ekrandan çık' : 'Tam ekrana geç'}
        >
          {isFullscreen ? (
            <Minimize2 size={16} strokeWidth={1.75} aria-hidden />
          ) : (
            <Maximize2 size={16} strokeWidth={1.75} aria-hidden />
          )}
        </button>
        <Link href={exitHref} className={styles.deckIconBtn} aria-label="Recap'i kapat">
          <X size={18} strokeWidth={1.75} aria-hidden />
        </Link>
      </div>

      {/* Masaüstü bento poster (plan §6.0/§0 Karar #7): aktif kart + filmstrip. */}
      <div className={styles.deckLayout}>
        <div className={styles.deckMain}>
          <div className={styles.storyBar}>
            {allCards.map((_, i) => (
              <div className={styles.storyBarSegment} key={i}>
                {i <= cardIndex && <div className={styles.storyBarFill} />}
              </div>
            ))}
          </div>

          <div className={styles.cardStage}>
            {cardIndex > 0 && (
              <button
                type="button"
                className={`${styles.sideNavBtn} ${styles.sideNavBtnLeft}`}
                onClick={goPrev}
                aria-label="Önceki kart"
              >
                ←
              </button>
            )}
            {cardIndex < allCards.length - 1 && (
              <button
                type="button"
                className={`${styles.sideNavBtn} ${styles.sideNavBtnRight}`}
                onClick={goNext}
                aria-label="Sonraki kart"
              >
                →
              </button>
            )}

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={cardIndex}
                initial={reduced ? undefined : { opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduced ? undefined : { opacity: 0, scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 380, damping: 34 }}
              >
                {allCards[cardIndex]}
              </motion.div>
            </AnimatePresence>

            <div className={styles.navZones} aria-hidden="true">
              <button type="button" className={styles.navZone} onClick={goPrev} aria-label="Önceki kart" />
              <button type="button" className={styles.navZone} onClick={goNext} aria-label="Sonraki kart" />
            </div>
          </div>

          <Link href={exitHref} className={styles.deckExitLink}>
            ← Arşive dön
          </Link>
        </div>

        <Filmstrip cards={allCards} labels={CARD_LABELS} activeIndex={cardIndex} onSelect={setCardIndex} />
      </div>
    </div>
  )
}
