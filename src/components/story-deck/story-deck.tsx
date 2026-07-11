'use client'

import { useMemo, useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import Link from 'next/link'
import type { Recap } from '@/lib/recap/read'
import type { VibeCardId } from '@/lib/vibe-cards/data'
import { CoverCard } from './cards/cover-card'
import { VolumeCard } from './cards/volume-card'
import { TopTracksArtistsCard } from './cards/top-tracks-artists-card'
import { GenreIdentityCard } from './cards/genre-identity-card'
import { ClosingCard } from './cards/closing-card'
import styles from './story-deck.module.css'

interface StoryDeckProps {
  recap: Recap
  exitHref?: string
  /** Sinyal-eşleştirmeli Vibe Kartı (matchVibeCard). Verilmezse ClosingCard seed'e düşer. */
  vibeCardId?: VibeCardId
}

/**
 * Story-Deck — Landmark Geometrik yön (Efendim onayı 2026-07-11).
 * Aylık recap 6 kart iskeleti (rosso-recap-module.md §2.1). Yıllık 14 kartlık
 * genişletme (§3.1) sonraki iterasyonda — bu ilk sürüm ortak 5 kart + kapanışı kurar.
 * Spring: { stiffness: 380, damping: 34 } — Rosso'nun kanonik motion kimliği (§6.3).
 */
export function StoryDeck({ recap, exitHref = '/recap', vibeCardId }: StoryDeckProps) {
  const reduced = useReducedMotion()
  const [cardIndex, setCardIndex] = useState(0)
  const { payload, period_label: periodLabel } = recap

  const dominantGenre = payload.genre_distribution[0]?.genre ?? null
  const fusionTitle = payload.persona?.fusion_title ?? `${periodLabel} Özeti`
  const frameSentence = payload.persona?.frame_sentence ?? `${payload.total_minutes} dakika müzik.`

  const cards = useMemo(
    () => [
      <CoverCard
        key="cover"
        periodLabel={periodLabel}
        fusionTitle={fusionTitle}
        frameSentence={frameSentence}
        dominantGenre={dominantGenre}
        index={0}
        total={6}
      />,
      <VolumeCard
        key="volume"
        periodLabel={periodLabel}
        totalMinutes={payload.total_minutes}
        trackCount={payload.track_count}
        artistCount={payload.artist_count}
        dominantGenre={dominantGenre}
        index={1}
        total={6}
      />,
      <TopTracksArtistsCard
        key="top"
        periodLabel={periodLabel}
        topTracks={payload.top_tracks}
        topArtists={payload.top_artists}
        dominantGenre={dominantGenre}
        index={2}
        total={6}
      />,
      <GenreIdentityCard
        key="genre"
        periodLabel={periodLabel}
        genreDistribution={payload.genre_distribution}
        index={3}
        total={6}
      />,
      <ClosingCard
        key="closing"
        periodLabel={periodLabel}
        fusionTitle={fusionTitle}
        totalMinutes={payload.total_minutes}
        artistCount={payload.artist_count}
        dominantGenre={dominantGenre}
        seed={`${recap.id}:${periodLabel}`}
        vibeCardId={vibeCardId}
        index={5}
        total={6}
      />,
    ],
    [periodLabel, fusionTitle, frameSentence, dominantGenre, payload, recap.id, vibeCardId]
  )

  const goNext = () => setCardIndex((i) => Math.min(i + 1, cards.length - 1))
  const goPrev = () => setCardIndex((i) => Math.max(i - 1, 0))

  return (
    <div className={styles.deckWrap}>
      <div className={styles.storyBar}>
        {cards.map((_, i) => (
          <div className={styles.storyBarSegment} key={i}>
            {i <= cardIndex && <div className={styles.storyBarFill} />}
          </div>
        ))}
      </div>

      <div style={{ position: 'relative', width: '100%', maxWidth: 380 }}>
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

        <div className={styles.navZones} aria-hidden="true">
          <button type="button" className={styles.navZone} onClick={goPrev} aria-label="Önceki kart" />
          <button type="button" className={styles.navZone} onClick={goNext} aria-label="Sonraki kart" />
        </div>
      </div>

      <div className={styles.deckControls}>
        <button
          type="button"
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
