'use client'

import { useState, type ReactNode } from 'react'
import { Dna, Clock, Sparkles, ArrowUpRight } from 'lucide-react'
import { Modal } from '@/components/ui/modal'
import { GenreDNA } from './genre-dna'
import { HeatmapChrono } from './heatmap-chrono'
import { getGenreColor } from '@/lib/genre-colors'
import type { GenreDistribution, ChronotypeSummary } from '@/lib/analytics/identity'
import styles from './identity-triptych.module.css'

/**
 * FAZ A (2026-07-25, bug raporu): Taste kimlik bölümü 4 ayrı görev promptunda
 * ısrarla "tek ana konteyner + 3 kompakt iç hücre yan yana + tıklanınca
 * backdrop-blur drawer" isteniyordu. Önceki tur yalnız plaket gruplaması yaptı;
 * bu bileşen asıl mimariyi kurar:
 *
 *   [ Tür DNA özeti | Kronotip özeti | Vibe özeti ]   ← tek plaket, 3 kompakt hücre
 *        ↓ tıkla                                        ← her hücre drawer açar
 *   ┌─ backdrop-blur drawer: tam GenreDNA / HeatmapChrono / Vibe detayı ─┐
 *
 * Mevcut zengin bileşenler (GenreDNA accordion, HeatmapChrono ısı haritası)
 * DRAWER İÇİNDE tam haliyle yaşar — veri akışı/props korunur, yalnız sunum değişir.
 */

type Cell = 'genre' | 'chrono' | 'vibe' | null

interface IdentityTriptychProps {
  genre: GenreDistribution
  chronotype: ChronotypeSummary
  /** Vibe hücresinde gösterilecek kısa ad. */
  vibeName: string
  /** Vibe drawer'ında render edilecek tam görsel/anlatı (server'dan VibeCardHero). */
  vibeContent: ReactNode
}

export function IdentityTriptych({ genre, chronotype, vibeName, vibeContent }: IdentityTriptychProps) {
  const [open, setOpen] = useState<Cell>(null)

  const topGenre = genre.available && genre.genres.length > 0 ? genre.genres[0] : null
  const topGenreColor = topGenre ? getGenreColor(topGenre.genre) : 'var(--color-accent)'
  const chronoReady = chronotype.available

  return (
    <section className={styles.plate} aria-label="Müzikal kimlik özeti">
      <div className={styles.grid}>
        {/* ── Hücre 1: Tür DNA'sı ── */}
        <button
          type="button"
          className={styles.cell}
          onClick={() => setOpen('genre')}
          style={{ '--cell-color': topGenreColor } as React.CSSProperties}
          aria-label="Tür DNA'sı detayını aç"
        >
          <span className={styles.cellIcon}><Dna size={16} aria-hidden /></span>
          <span className={styles.cellLabel}>Tür DNA&apos;sı</span>
          <span className={styles.cellValue}>
            {topGenre ? topGenre.genre : 'Veri bekleniyor'}
          </span>
          {topGenre && (
            <span className={styles.cellMeta}>%{topGenre.percentage.toFixed(0)} baskın</span>
          )}
          <ArrowUpRight size={14} className={styles.cellArrow} aria-hidden />
        </button>

        {/* ── Hücre 2: Kronotip ── */}
        <button
          type="button"
          className={styles.cell}
          onClick={() => setOpen('chrono')}
          aria-label="Kronotip detayını aç"
        >
          <span className={styles.cellIcon}><Clock size={16} aria-hidden /></span>
          <span className={styles.cellLabel}>Kronotip</span>
          <span className={styles.cellValue}>
            {chronoReady ? chronotype.label : 'Veri bekleniyor'}
          </span>
          {chronoReady && (
            <span className={styles.cellMeta}>Zirve {chronotype.peakHourLabel}</span>
          )}
          <ArrowUpRight size={14} className={styles.cellArrow} aria-hidden />
        </button>

        {/* ── Hücre 3: Vibe ── */}
        <button
          type="button"
          className={styles.cell}
          onClick={() => setOpen('vibe')}
          aria-label="Vibe kartı detayını aç"
        >
          <span className={styles.cellIcon}><Sparkles size={16} aria-hidden /></span>
          <span className={styles.cellLabel}>Vibe</span>
          <span className={styles.cellValue}>{vibeName}</span>
          <span className={styles.cellMeta}>Kimlik görselin</span>
          <ArrowUpRight size={14} className={styles.cellArrow} aria-hidden />
        </button>
      </div>

      {/* ── Drawer'lar — tam bileşenler backdrop-blur yüzeyde ── */}
      <Modal open={open === 'genre'} onClose={() => setOpen(null)} title="Tür DNA'sı">
        <GenreDNA data={genre} />
      </Modal>
      <Modal open={open === 'chrono'} onClose={() => setOpen(null)} title="Dinleme Kronotipin">
        <HeatmapChrono data={chronotype} />
      </Modal>
      <Modal open={open === 'vibe'} onClose={() => setOpen(null)} title="Vibe Kartın">
        <div className={styles.vibeDrawer}>{vibeContent}</div>
      </Modal>
    </section>
  )
}
