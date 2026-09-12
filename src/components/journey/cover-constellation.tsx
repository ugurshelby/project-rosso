'use client'

import { useState, useMemo, type CSSProperties } from 'react'
import { Music, Anchor, Moon, Flame } from 'lucide-react'
import type { JourneyCover, YearPalette, JourneyLatentDimensions } from '@/lib/journey/types'
import { CoverArt, sizedUrl } from '@/components/media/cover-art'
import { displayTrackTitle } from '@/lib/journey/display-title'
import styles from './cover-constellation.module.css'

interface CoverConstellationProps {
  year: number
  covers: JourneyCover[]
  palette: YearPalette
  latent: JourneyLatentDimensions
}

function formatCentroid(hourFloat: number): string {
  const totalMin = Math.round(hourFloat * 60)
  const h = Math.floor(totalMin / 60) % 24
  const m = totalMin % 60
  const pad = (n: number) => n.toString().padStart(2, '0')
  return `${pad(h)}:${pad(m)}`
}

export function CoverConstellation({
  year,
  covers,
  palette,
  latent,
}: CoverConstellationProps) {
  const displayCovers = useMemo(() => covers.slice(0, 10), [covers])
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(
    displayCovers[0]?.trackId ?? null
  )

  const selectedCover = useMemo(() => {
    return displayCovers.find((c) => c.trackId === selectedTrackId) ?? displayCovers[0] ?? null
  }, [displayCovers, selectedTrackId])

  // Latent insights
  const comet = latent.obsessionTopology.comets?.[0] ?? null
  const pillar = latent.obsessionTopology.pillars?.[0] ?? null
  const circadian = latent.circadianDrift

  const nightPercent = Math.round((circadian?.nightShare ?? 0.4) * 100)
  const dayPercent = 100 - nightPercent

  return (
    <div
      className={styles.constellationWrapper}
      style={
        {
          '--y-glow': palette.glow,
          '--y-accent': palette.accent,
        } as CSSProperties
      }
    >
      {/* ── Adaptive Mosaic Grid ─────────────────────────────────── */}
      <div className={styles.mosaicGrid} role="region" aria-label={`${year} En Çok Dinlenen Şarkılar`}>
        {displayCovers.map((cover, idx) => {
          const isHero = idx === 0
          const isSelected = selectedCover?.trackId === cover.trackId
          const rank = idx + 1

          return (
            <button
              key={`${year}-track-${cover.trackId || idx}`}
              type="button"
              className={`${styles.mosaicCell} ${isHero ? styles.cellHero : idx < 4 ? styles.cellMedium : styles.cellCompact} ${isSelected ? styles.cellActive : ''}`}
              onClick={() => setSelectedTrackId(cover.trackId)}
              aria-label={`#${rank} ${cover.title} — ${cover.artist} (${cover.plays} dinleme)`}
            >
              <div className={styles.cellImageWrap}>
                <CoverArt
                  kind="track"
                  id={cover.trackId}
                  src={cover.imageUrl ? sizedUrl(cover.imageUrl, isHero ? 320 : 160) : null}
                  size={isHero ? 320 : 160}
                  alt={`${cover.artist} — ${cover.title}`}
                  className={styles.cellImage}
                  fallback={<Music size={isHero ? 32 : 18} aria-hidden />}
                />
              </div>
              <div className={styles.cellScrim} aria-hidden />

              <span className={styles.cellBadgeRank}>
                {isHero ? 'APEX #1' : `#${rank}`}
              </span>

              <div className={styles.cellInfo}>
                <span className={styles.cellTitle} title={cover.title}>
                  {displayTrackTitle(cover.title)}
                </span>
                <span className={styles.cellArtist} title={cover.artist}>
                  {cover.artist}
                </span>
                <span className={styles.cellPlays}>
                  {cover.plays.toLocaleString('tr-TR')} dinleme
                </span>
              </div>
            </button>
          )
        })}
      </div>

      {/* ── Active Track Details (Tap / Click Feedback) ───────────── */}
      {selectedCover && (
        <div className={styles.activeDetailPlaque}>
          <div className={styles.activeDetailMeta}>
            <span className={styles.activeDetailTitle}>
              {displayTrackTitle(selectedCover.title)}
            </span>
            <span className={styles.activeDetailArtist}>
              {selectedCover.artist}
            </span>
          </div>
          <div className={styles.activeDetailBadge}>
            <span>{selectedCover.plays.toLocaleString('tr-TR')} plays</span>
          </div>
        </div>
      )}

      {/* ── Integrated Micro Latent Indicators ───────────────────── */}
      <div className={styles.latentRow}>
        {/* Circadian Indicator */}
        <div className={styles.latentCard}>
          <div className={styles.latentHeader}>
            <Moon size={13} className={styles.latentIcon} aria-hidden />
            <span>24S Sirkadiyen Ritim</span>
          </div>
          <div className={styles.latentContent}>
            <span className={styles.latentPrimaryText}>
              Ağırlık: {formatCentroid(circadian.centroidHour)} (Pik {circadian.peakHour}:00)
            </span>
            <span className={styles.latentSecondaryText}>
              Gece %{nightPercent} · Gündüz %{dayPercent}
            </span>
            <div className={styles.circadianMiniBar} aria-hidden>
              <div className={styles.circadianNightSegment} style={{ width: `${nightPercent}%` }} />
              <div className={styles.circadianDaySegment} style={{ width: `${dayPercent}%` }} />
            </div>
          </div>
        </div>

        {/* Comet Flash Obsession */}
        {comet && (
          <div className={styles.latentCard}>
            <div className={styles.latentHeader}>
              <Flame size={13} className={styles.latentIcon} aria-hidden />
              <span>Comet · Ani Takıntı</span>
            </div>
            <div className={styles.latentContent}>
              <span className={styles.latentPrimaryText} title={comet.title}>
                {displayTrackTitle(comet.title)}
              </span>
              <span className={styles.latentSecondaryText}>
                {comet.artist} · {comet.plays} dinleme {comet.spanDays ? `(${comet.spanDays} günde)` : ''}
              </span>
            </div>
          </div>
        )}

        {/* Pillar Enduring Anchor */}
        {pillar && (
          <div className={styles.latentCard}>
            <div className={styles.latentHeader}>
              <Anchor size={13} className={styles.latentIcon} aria-hidden />
              <span>Pillar · Yıllık Omurga</span>
            </div>
            <div className={styles.latentContent}>
              <span className={styles.latentPrimaryText} title={pillar.title}>
                {displayTrackTitle(pillar.title)}
              </span>
              <span className={styles.latentSecondaryText}>
                {pillar.artist} · {pillar.plays} dinleme {pillar.activeMonths ? `(${pillar.activeMonths} ay aktif)` : ''}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
