'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { Maximize2, Minimize2, Share2, X } from 'lucide-react'
import Link from 'next/link'
import type { Recap, RecapGenre } from '@/lib/recap/read'
import type { VibeCardId } from '@/lib/vibe-cards/data'
import { resolveGenreGradient } from '@/lib/genre/genre-palettes'
import { useToast } from '@/components/ui/toast'
import { useSidebar } from '@/lib/sidebar-context'
import { CoverCard } from './cards/cover-card'
import { VolumeCard } from './cards/volume-card'
import { TopTracksArtistsCard } from './cards/top-tracks-artists-card'
import { GenreIdentityCard } from './cards/genre-identity-card'
import { ClosingCard } from './cards/closing-card'
import { Filmstrip } from './filmstrip'
import styles from './story-deck.module.css'

const CARD_LABELS = ['Kapak', 'Hacim', 'Top', 'Tür', 'Kapanış']

/**
 * Kart arka planı — TÜRE GÖRE SIRALI palet (2026-07-14, plan §6.1).
 *
 * Önceki sistem (VARIANT_GEOMETRY) kart-TİPİNE sabit renk veriyordu (Hacim
 * hep amber, Top hep turuncu...) — dönemin gerçek karakterine bakmıyordu.
 * Yeni sistem: kart N, dönemin N'inci en baskın türünün paletini taşır.
 * Örn. Ocak 2023 sırası Pop→Hip-Hop→Rock→Alternatif→Ambient ise, 5 kart
 * sırayla bu 5 türün rengini taşır — her kart görsel olarak ayrışır VE
 * "bu dönemin karakteri" anlatıya girer. 5 türden az varsa döngüsel sarar.
 */
function ambientColorsForIndex(
  cardIndex: number,
  genreDistribution: RecapGenre[],
): { from: string; to: string } {
  if (genreDistribution.length === 0) {
    return { from: '#1B3A6B', to: '#060C14' }
  }
  const genre = genreDistribution[cardIndex % genreDistribution.length]!.genre
  const g = resolveGenreGradient(genre)
  return { from: g.colorBottom, to: g.colorTop }
}

interface StoryDeckProps {
  recap: Recap
  exitHref?: string
  /** Sinyal-eşleştirmeli Vibe Kartı (matchVibeCard). Verilmezse ClosingCard seed'e düşer. */
  vibeCardId?: VibeCardId
}

/**
 * Story-Deck — Landmark Geometrik yön (Efendim onayı 2026-07-11).
 * 2026-07-14 revizyonu: Milestones anketi deck'ten kalktı (Journey kilidi artık
 * ayrı bir ritüel ekranından açılıyor, plan §1) — deck her zaman 5 kart.
 * Spring: { stiffness: 380, damping: 34 } — Rosso'nun kanonik motion kimliği (§6.3).
 */
export function StoryDeck({ recap, exitHref = '/recap', vibeCardId }: StoryDeckProps) {
  const reduced = useReducedMotion()
  const [cardIndex, setCardIndex] = useState(0)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const deckRef = useRef<HTMLDivElement>(null)
  const { collapsed } = useSidebar()
  const { payload, period_label: periodLabel } = recap

  const fusionTitle = payload.persona?.fusion_title ?? `${periodLabel} Özeti`
  const frameSentence = payload.persona?.frame_sentence ?? `${payload.total_minutes} dakika müzik.`

  const total = 5
  // Her kart, dönemin N'inci en baskın türünün paletini taşır (plan §6.1).
  const genreForCard = useCallback(
    (i: number): string | null => {
      const dist = payload.genre_distribution
      if (dist.length === 0) return null
      return dist[i % dist.length]!.genre
    },
    [payload.genre_distribution],
  )

  const cards = useMemo(
    () => [
      <CoverCard
        key="cover"
        periodLabel={periodLabel}
        fusionTitle={fusionTitle}
        frameSentence={frameSentence}
        dominantGenre={genreForCard(0)}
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
        dominantGenre={genreForCard(1)}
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
        dominantGenre={genreForCard(2)}
        index={2}
        total={total}
      />,
      <GenreIdentityCard
        key="genre"
        periodLabel={periodLabel}
        genreDistribution={payload.genre_distribution}
        dominantShare={payload.dominant_genre_share}
        dominantGenre={genreForCard(3)}
        index={3}
        total={total}
      />,
      <ClosingCard
        key="closing"
        periodLabel={periodLabel}
        fusionTitle={fusionTitle}
        dominantGenre={genreForCard(4)}
        seed={`${recap.id}:${periodLabel}`}
        vibeCardId={vibeCardId}
        totalMinutes={payload.total_minutes}
        trackCount={payload.track_count}
        artistCount={payload.artist_count}
        index={4}
        total={total}
      />,
    ],
    [periodLabel, fusionTitle, frameSentence, payload, recap.id, vibeCardId, genreForCard],
  )

  const closingCardIndex = cards.length - 1
  const { toast } = useToast()
  const ambient = ambientColorsForIndex(cardIndex, payload.genre_distribution)

  const goNext = useCallback(() => setCardIndex((i) => Math.min(i + 1, cards.length - 1)), [cards.length])
  const goPrev = useCallback(() => setCardIndex((i) => Math.max(i - 1, 0)), [])

  // Tam ekran — RECAP'te OPSİYONEL (plan §1.3, Journey'nin zorunlu davranışından
  // farklı). ESC tarayıcı native davranışıyla zaten çıkarır; F tuşu da yakalanır.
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
      ref={deckRef}
      className={`${styles.deckWrap} ${isFullscreen ? styles.deckWrapFullscreen : ''}`}
      style={{
        '--ambient-from': ambient.from,
        '--ambient-to': ambient.to,
        '--sidebar-w': collapsed ? '60px' : '220px',
      } as CSSProperties}
    >
      {/* Desktop ambient glow — kartın rengiyle boşluğu doldurur, "tamamlanmamış"
          boş-viewport hissini giderir (Efendim, 2026-07-13). Mobilde görünmez. */}
      <div className={styles.ambientBg} aria-hidden="true" />

      {/* Desktop-only: sağ üstte paylaş + tam ekran (opsiyonel, plan §1.3) + kapat. */}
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

      {/* Masaüstü bento poster (plan §6.0/§0 Karar #7): aktif kart + yanında
          küçük filmstrip önizlemesi. Mobilde deckMain/deckLayout görsel
          olarak fark etmez (CSS flex-direction:column kalır, filmstrip
          display:none). */}
      <div className={styles.deckLayout}>
        <div className={styles.deckMain}>
          <div className={styles.storyBar}>
            {cards.map((_, i) => (
              <div className={styles.storyBarSegment} key={i}>
                {i <= cardIndex && <div className={styles.storyBarFill} />}
              </div>
            ))}
          </div>

          {/* Instagram Stories navigasyonu (2026-07-14, plan §1.3): sağ/sol
              tıklama ile geçiş — alttaki ok+sayaç kontrol çubuğu kaldırıldı.
              Desktop'ta ayrıca kenar okları (hover'da görünür) kalıyor. */}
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

            <div className={styles.navZones} aria-hidden="true">
              <button type="button" className={styles.navZone} onClick={goPrev} aria-label="Önceki kart" />
              <button type="button" className={styles.navZone} onClick={goNext} aria-label="Sonraki kart" />
            </div>
          </div>

          <Link href={exitHref} className={styles.deckExitLink}>
            ← Arşive dön
          </Link>
        </div>

        <Filmstrip cards={cards} labels={CARD_LABELS} activeIndex={cardIndex} onSelect={setCardIndex} />
      </div>
    </div>
  )
}
