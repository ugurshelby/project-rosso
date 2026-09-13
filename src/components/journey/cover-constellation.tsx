'use client'

import { useMemo, type CSSProperties } from 'react'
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


export function CoverConstellation({
  year,
  covers,
  palette,
  latent,
}: CoverConstellationProps) {
  const displayCovers = useMemo(() => covers.slice(0, 10), [covers])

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
      {/* ── Cinematic Focus: Top 3 Tracks ───────────────────────────── */}
      <div className={styles.cinematicGallery} role="region" aria-label={`${year} Öne Çıkan Şarkılar`}>
        {displayCovers.slice(0, 3).map((cover, idx) => {
          const isApex = idx === 0
          return (
            <div
              key={`${year}-track-${cover.trackId}`}
              className={`${styles.cinematicCard} ${isApex ? styles.cardApex : styles.cardSecondary}`}
            >
              <div className={styles.cinematicCoverWrap}>
                <CoverArt
                  kind="track"
                  id={cover.trackId}
                  src={cover.imageUrl ? sizedUrl(cover.imageUrl, isApex ? 400 : 200) : null}
                  size={isApex ? 400 : 200}
                  alt={`${cover.artist} — ${cover.title}`}
                  className={styles.cinematicImage}
                  fallback={<Music size={isApex ? 40 : 24} aria-hidden />}
                />
              </div>
              <div className={styles.cinematicMeta}>
                <span className={styles.cinematicRank}>{isApex ? 'YILIN ŞARKISI' : `#${idx + 1}`}</span>
                <span className={styles.cinematicTitle} title={cover.title}>
                  {displayTrackTitle(cover.title)}
                </span>
                <span className={styles.cinematicArtist} title={cover.artist}>
                  {cover.artist}
                </span>
              </div>
            </div>
          )
        })}
      </div>

      {/* ── Story-First Latent Insights ────────────────────────────── */}
      <div className={styles.storyRow}>
        {/* Gece/Gündüz (Circadian) */}
        <div className={styles.storyCard}>
          <Moon size={16} className={styles.storyIcon} aria-hidden />
          <p className={styles.storyText}>
            {nightPercent > 60 
              ? `Geceleri senin zamanındı. Dinlemelerinin büyük kısmı karanlık çöktüğünde (%${nightPercent}) gerçekleşti. Özellikle saat ${circadian.peakHour}:00 suları favorindi.`
              : `Güneşin altındaydın. Gündüz ritmine ayak uydurdun (%${dayPercent}). En çok saat ${circadian.peakHour}:00 civarında dinledin.`}
          </p>
        </div>

        {/* Takıntı (Comet) */}
        {comet && (
          <div className={styles.storyCard}>
            <Flame size={16} className={styles.storyIcon} aria-hidden />
            <p className={styles.storyText}>
              Bazen bir şarkıya takılıp kalırsın. <strong>{displayTrackTitle(comet.title)}</strong> tam böyleydi. Sadece {comet.spanDays} gün içinde tam {comet.plays} kez başa sardın.
            </p>
          </div>
        )}

        {/* Omurga (Pillar) */}
        {pillar && (
          <div className={styles.storyCard}>
            <Anchor size={16} className={styles.storyIcon} aria-hidden />
            <p className={styles.storyText}>
              Yıl boyu seni terk etmeyen bir sığınak: <strong>{displayTrackTitle(pillar.title)}</strong>. {pillar.activeMonths} ay boyunca {pillar.plays} kez bu şarkıya döndün.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
