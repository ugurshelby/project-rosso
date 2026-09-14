'use client'

import { memo, useMemo, type CSSProperties } from 'react'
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
  isFirstYear?: boolean
}


export const CoverConstellation = memo(function CoverConstellation({
  year,
  covers,
  palette,
  latent,
  isFirstYear = false,
}: CoverConstellationProps) {
  const topThree = useMemo(() => covers.slice(0, 3), [covers])
  const orbitCovers = useMemo(() => covers.slice(3, 10), [covers])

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
        {topThree.map((cover, idx) => {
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
                  src={cover.imageUrl ? sizedUrl(cover.imageUrl, isApex ? 480 : 280) : null}
                  size={isApex ? 480 : 280}
                  responsive
                  priority={isFirstYear && isApex}
                  alt={`${cover.artist} — ${cover.title}`}
                  className={styles.cinematicImage}
                  fallback={<Music size={isApex ? 40 : 24} aria-hidden />}
                />
                <span className={styles.coverInnerRim} aria-hidden />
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

      {/* ── Orbit Shelf: Tracks 4-10 (Curated Archive) ──────────────── */}
      {orbitCovers.length > 0 && (
        <div className={styles.orbitShelf} role="region" aria-label={`${year} Yılının Diğer Önemli Parçaları`}>
          <div className={styles.orbitHeader}>
            <span className={styles.orbitEyebrow}>Yörüngedeki İzler</span>
            <span className={styles.orbitSub}>Top 10’u tamamlayan {orbitCovers.length} parça</span>
          </div>
          <div className={styles.orbitGrid}>
            {orbitCovers.map((cover, idx) => (
              <div key={`${year}-orbit-${cover.trackId}`} className={styles.orbitItem}>
                <div className={styles.orbitThumbWrap}>
                  <CoverArt
                    kind="track"
                    id={cover.trackId}
                    src={cover.imageUrl ? sizedUrl(cover.imageUrl, 140) : null}
                    size={140}
                    responsive
                    priority={false}
                    alt={`${cover.artist} — ${cover.title}`}
                    className={styles.orbitImage}
                    fallback={<Music size={18} aria-hidden />}
                  />
                  <span className={styles.orbitThumbRim} aria-hidden />
                  <span className={styles.orbitRankBadge}>#{idx + 4}</span>
                </div>
                <div className={styles.orbitMeta}>
                  <span className={styles.orbitTitle} title={cover.title}>
                    {displayTrackTitle(cover.title)}
                  </span>
                  <span className={styles.orbitArtist} title={cover.artist}>
                    {cover.artist}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Story-First Latent Insights (Field Notes) ────────────────── */}
      <div className={styles.storyRow} role="region" aria-label={`${year} Dinleme Karakteri`}>
        {/* Gece/Gündüz (Circadian) */}
        <div className={styles.storyCard}>
          <div className={styles.storyIconBadge}>
            <Moon size={16} className={styles.storyIcon} aria-hidden />
          </div>
          <div className={styles.storyContent}>
            <span className={styles.storyLabel}>Sirkadiyen Ritim</span>
            <p className={styles.storyText}>
              {nightPercent > 60 
                ? `Geceleri senin zamanındı. Dinlemelerinin büyük kısmı karanlık çöktüğünde (%${nightPercent}) gerçekleşti. Özellikle saat ${circadian.peakHour}:00 suları favorindi.`
                : `Güneşin altındaydın. Gündüz ritmine ayak uydurdun (%${dayPercent}). En çok saat ${circadian.peakHour}:00 civarında dinledin.`}
            </p>
          </div>
        </div>

        {/* Takıntı (Comet) */}
        {comet && (
          <div className={styles.storyCard}>
            <div className={styles.storyIconBadge}>
              <Flame size={16} className={styles.storyIcon} aria-hidden />
            </div>
            <div className={styles.storyContent}>
              <span className={styles.storyLabel}>Yörünge Takıntısı</span>
              <p className={styles.storyText}>
                Bazen bir şarkıya takılıp kalırsın. <strong>{displayTrackTitle(comet.title)}</strong> tam böyleydi. Sadece {comet.spanDays} gün içinde tam {comet.plays} kez başa sardın.
              </p>
            </div>
          </div>
        )}

        {/* Omurga (Pillar) */}
        {pillar && (
          <div className={styles.storyCard}>
            <div className={styles.storyIconBadge}>
              <Anchor size={16} className={styles.storyIcon} aria-hidden />
            </div>
            <div className={styles.storyContent}>
              <span className={styles.storyLabel}>Zamanın Sığınağı</span>
              <p className={styles.storyText}>
                Yıl boyu seni terk etmeyen bir sığınak: <strong>{displayTrackTitle(pillar.title)}</strong>. {pillar.activeMonths} ay boyunca {pillar.plays} kez bu şarkıya döndün.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
})
