'use client'

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { Share2, X } from 'lucide-react'
import Link from 'next/link'
import type { Recap } from '@/lib/recap/read'
import type { VibeCardId } from '@/lib/vibe-cards/data'
import { MilestonesSurvey } from '@/components/journey/milestones-survey'
import { getGenreGeometry } from '@/lib/story-deck/genre-geometry'
import { CoverCard } from './cards/cover-card'
import { VolumeCard } from './cards/volume-card'
import { TopTracksArtistsCard } from './cards/top-tracks-artists-card'
import { GenreIdentityCard } from './cards/genre-identity-card'
import { ClosingCard } from './cards/closing-card'
import { VARIANT_GEOMETRY } from './genre-geometry-field'
import { useToast } from '@/components/ui/toast'
import styles from './story-deck.module.css'

type CardVariant = 'cover' | 'volume' | 'top' | 'genre' | 'closing' | 'milestones'

/** Aktif kartın ambient arka plan rengi — desktop'ta boş alanı dolduran blur glow. */
function ambientColorsFor(variant: CardVariant, dominantGenre: string | null): { from: string; to: string } {
  if (variant === 'milestones') return { from: '#1B3A6B', to: '#060C14' }
  if (variant === 'cover') {
    const geo = getGenreGeometry(dominantGenre)
    return { from: geo.gradientFrom, to: geo.gradientTo }
  }
  const geo = VARIANT_GEOMETRY[variant]
  return geo ? { from: geo.gradientFrom, to: geo.gradientTo } : { from: '#1B3A6B', to: '#060C14' }
}

interface StoryDeckProps {
  recap: Recap
  exitHref?: string
  /** Sinyal-eşleştirmeli Vibe Kartı (matchVibeCard). Verilmezse ClosingCard seed'e düşer. */
  vibeCardId?: VibeCardId
}

/**
 * Story-Deck — Landmark Geometrik yön (Efendim onayı 2026-07-11).
 * Yıllık recap'lerde kapanıştan sonra MILESTONES anketi (§5.1).
 * Spring: { stiffness: 380, damping: 34 } — Rosso'nun kanonik motion kimliği (§6.3).
 */
export function StoryDeck({ recap, exitHref = '/recap', vibeCardId }: StoryDeckProps) {
  const reduced = useReducedMotion()
  const [cardIndex, setCardIndex] = useState(0)
  const { payload, period_label: periodLabel, period_type: periodType } = recap
  const isYearly = periodType === 'year'

  const dominantGenre = payload.genre_distribution[0]?.genre ?? null
  const fusionTitle = payload.persona?.fusion_title ?? `${periodLabel} Özeti`
  const frameSentence = payload.persona?.frame_sentence ?? `${payload.total_minutes} dakika müzik.`

  const baseTotal = 5
  const total = isYearly ? baseTotal + 1 : baseTotal

  const cards = useMemo(() => {
    const base = [
      <CoverCard
        key="cover"
        periodLabel={periodLabel}
        fusionTitle={fusionTitle}
        frameSentence={frameSentence}
        dominantGenre={dominantGenre}
        identityWords={payload.persona?.identity_words}
        index={0}
        total={total}
      />,
      <VolumeCard
        key="volume"
        periodLabel={periodLabel}
        totalMinutes={payload.total_minutes}
        trackCount={payload.track_count}
        artistCount={payload.artist_count}
        dominantGenre={dominantGenre}
        hourly={payload.hourly}
        peakHour={payload.peak_hour}
        index={1}
        total={total}
      />,
      <TopTracksArtistsCard
        key="top"
        periodLabel={periodLabel}
        topTracks={payload.top_tracks}
        topArtists={payload.top_artists}
        dominantGenre={dominantGenre}
        index={2}
        total={total}
      />,
      <GenreIdentityCard
        key="genre"
        periodLabel={periodLabel}
        genreDistribution={payload.genre_distribution}
        dominantShare={payload.dominant_genre_share}
        index={3}
        total={total}
      />,
      <ClosingCard
        key="closing"
        periodLabel={periodLabel}
        fusionTitle={fusionTitle}
        totalMinutes={payload.total_minutes}
        trackCount={payload.track_count}
        artistCount={payload.artist_count}
        dominantGenre={dominantGenre}
        seed={`${recap.id}:${periodLabel}`}
        vibeCardId={vibeCardId}
        index={4}
        total={total}
      />,
    ]

    // Anket YIL BAZLI (0069): cevap hangi yıla ait olduğu bilinerek kaydedilir.
    // Yıllık recap'te periodLabel zaten "2023" gibi dört haneli yıldır; değilse
    // anket GÖSTERİLMEZ (yılı bilmeden cevabı nereye yazacağımızı bilemeyiz).
    const surveyYear = isYearly && /^\d{4}$/.test(periodLabel) ? Number(periodLabel) : null

    if (surveyYear !== null) {
      base.push(
        <MilestonesSurvey
          key="milestones"
          year={surveyYear}
          periodLabel={periodLabel}
          index={5}
          total={total}
        />
      )
    }

    return base
  }, [periodLabel, fusionTitle, frameSentence, dominantGenre, payload, recap.id, vibeCardId, isYearly, total])

  // Kart sırası SABİT (cover→volume→top→genre→closing→milestones?) — ambient
  // arka plan rengi için hangi index'in hangi variant olduğunu bilmemiz gerekiyor.
  const cardVariants: CardVariant[] = useMemo(() => {
    const v: CardVariant[] = ['cover', 'volume', 'top', 'genre', 'closing']
    if (cards.length > baseTotal) v.push('milestones')
    return v
  }, [cards.length])

  const closingCardIndex = isYearly ? cards.length - 2 : cards.length - 1
  const isMilestonesCard = isYearly && cardIndex === cards.length - 1
  const { toast } = useToast()
  const ambient = ambientColorsFor(cardVariants[cardIndex] ?? 'cover', dominantGenre)

  const goNext = () => setCardIndex((i) => Math.min(i + 1, cards.length - 1))
  const goPrev = () => setCardIndex((i) => Math.max(i - 1, 0))

  // FAZ R6: kapanış kartına gelmek = "bu recap'i sonuna kadar izledim".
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
      className={styles.deckWrap}
      style={{ '--ambient-from': ambient.from, '--ambient-to': ambient.to } as CSSProperties}
    >
      {/* Desktop ambient glow — kartın rengiyle boşluğu doldurur, "tamamlanmamış"
          boş-viewport hissini giderir (Efendim, 2026-07-13). Mobilde görünmez. */}
      <div className={styles.ambientBg} aria-hidden="true" />

      {/* Desktop-only: sağ üstte paylaş (yer tutucu) + kapat. */}
      <div className={styles.deckTopBar}>
        <button
          type="button"
          className={styles.deckIconBtn}
          onClick={() => toast('info', 'Paylaşım çok yakında geliyor.')}
          aria-label="Recap'i paylaş"
        >
          <Share2 size={16} strokeWidth={1.75} aria-hidden />
        </button>
        <Link href={exitHref} className={styles.deckIconBtn} aria-label="Recap'i kapat">
          <X size={18} strokeWidth={1.75} aria-hidden />
        </Link>
      </div>

      <div className={styles.storyBar}>
        {cards.map((_, i) => (
          <div className={styles.storyBarSegment} key={i}>
            {i <= cardIndex && <div className={styles.storyBarFill} />}
          </div>
        ))}
      </div>

      <div className={styles.cardStage}>
        {/* Desktop-only yan oklar — kartın kenarına dikey ortalanmış (Instagram story deseni). */}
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
        {cardIndex < cards.length - 1 && (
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
            {cards[cardIndex]}
          </motion.div>
        </AnimatePresence>

        {!isMilestonesCard && (
          <div className={styles.navZones} aria-hidden="true">
            <button type="button" className={styles.navZone} onClick={goPrev} aria-label="Önceki kart" />
            <button type="button" className={styles.navZone} onClick={goNext} aria-label="Sonraki kart" />
          </div>
        )}
      </div>

      <div className={styles.deckControls}>
        <button
          type="button"
          data-testid="deck-prev"
          className={styles.deckControlBtn}
          onClick={goPrev}
          disabled={cardIndex === 0}
          aria-label="Önceki kart"
        >
          ←
        </button>
        <span>
          {cardIndex + 1} / {cards.length}
        </span>
        <button
          type="button"
          data-testid="deck-next"
          className={styles.deckControlBtn}
          onClick={goNext}
          disabled={cardIndex === cards.length - 1}
          aria-label="Sonraki kart"
        >
          →
        </button>
      </div>

      <Link href={exitHref} className={styles.deckExitLink}>
        ← Arşive dön
      </Link>
    </div>
  )
}
