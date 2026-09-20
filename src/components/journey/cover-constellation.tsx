'use client'

import { memo, useMemo, type CSSProperties } from 'react'
import { Music, Anchor, Moon, Flame } from 'lucide-react'
import type { JourneyCover, YearPalette, JourneyLatentDimensions } from '@/lib/journey/types'
import type { JourneyYilHikayesi } from '@/lib/analytics/editorial-read'
import { CoverArt, sizedUrl } from '@/components/media/cover-art'
import { displayTrackTitle } from '@/lib/journey/display-title'
import styles from './cover-constellation.module.css'

interface CoverConstellationProps {
  year: number
  covers: JourneyCover[]
  palette: YearPalette
  latent: JourneyLatentDimensions
  /**
   * `latent` GERÇEK ölçüm mü, yoksa `getYearLatent()` yedeği mi? Yedek, yıl numarasından
   * üretilmiş SAHTE saat dağılımı ve sabit %40 gece payıdır (canlıda `journey_year_pkg`
   * satırlarında `latent` yok). Sahte değer kullanıcıya gerçek gibi gösterilmez.
   */
  realLatent?: boolean
  /** AI hikâye satırları — `journey_year_facts` (gerçek olgular) üzerine yazılmış. */
  stories?: JourneyYilHikayesi
  isFirstYear?: boolean
}

/**
 * Yıl sahnesinin görsel gövdesi.
 *
 * Yerleşim, dikey bir şerit değil bir bento ızgarasıdır: apex kapak solda iki
 * satır boyunca uzanır, 2. ve 3. parça onun sağında yan yana durur, yörünge rafı
 * onların altını doldurur ve alan notları en altta tam genişlikte üç sütuna
 * yayılır. Böylece bir yıl tek ekrana sığar; başlıklar kapağın altında ayrı bir
 * blok yerine kapağın üstünde, cam bir perdenin içinde yaşar (apple-design §12).
 */
export const CoverConstellation = memo(function CoverConstellation({
  year,
  covers,
  palette,
  latent,
  realLatent = false,
  stories,
  isFirstYear = false,
}: CoverConstellationProps) {
  const apex = covers[0] ?? null
  const runnersUp = useMemo(() => covers.slice(1, 3), [covers])
  const orbitCovers = useMemo(() => covers.slice(3, 10), [covers])

  // Latent insights
  const comet = latent.obsessionTopology.comets?.[0] ?? null
  const pillar = latent.obsessionTopology.pillars?.[0] ?? null
  const circadian = latent.circadianDrift

  // Hikâye satırı kararı: AI yorumu (gerçek olgulardan) > gerçek ölçümün şablonu > HİÇBİRİ.
  // Sahte yedekten satır ÜRETİLMEZ.
  const circadianMetni = stories?.circadian ?? null
  const cometMetni = stories?.comet ?? null
  const pillarMetni = stories?.pillar ?? null
  const gosterCircadian = Boolean(circadianMetni) || realLatent
  const gosterComet = Boolean(cometMetni) || (realLatent && comet !== null)
  const gosterPillar = Boolean(pillarMetni) || (realLatent && pillar !== null)
  const anyStory = gosterCircadian || gosterComet || gosterPillar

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
      {/* ── Apex: Song of the Year ──────────────────────────────────── */}
      {apex && (
        <div className={styles.apexCell} role="region" aria-label={`${year} song of the year`}>
          <div className={styles.apexCard}>
            <div className={styles.apexCoverWrap}>
              <CoverArt
                kind="track"
                id={apex.trackId}
                src={apex.imageUrl ? sizedUrl(apex.imageUrl, 640) : null}
                size={640}
                responsive
                priority={isFirstYear}
                alt={`${apex.artist} — ${apex.title}`}
                className={styles.apexImage}
                fallback={<Music size={44} aria-hidden />}
              />
              <span className={styles.apexScrim} aria-hidden />
              <span className={styles.coverInnerRim} aria-hidden />
              <div className={styles.apexOverlayMeta}>
                <span className={styles.apexRank}>SONG OF THE YEAR</span>
                <span className={styles.apexTitle} title={apex.title}>
                  {displayTrackTitle(apex.title)}
                </span>
                <span className={styles.apexArtist} title={apex.artist}>
                  {apex.artist}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Runners-up: #2 and #3 side by side ──────────────────────── */}
      {runnersUp.length > 0 && (
        <div className={styles.runnerCell} role="region" aria-label={`${year} runner-up tracks`}>
          {runnersUp.map((cover, idx) => (
            <div key={`${year}-runner-${cover.trackId}`} className={styles.runnerCard}>
              <div className={styles.runnerCoverWrap}>
                <CoverArt
                  kind="track"
                  id={cover.trackId}
                  src={cover.imageUrl ? sizedUrl(cover.imageUrl, 320) : null}
                  size={320}
                  responsive
                  priority={false}
                  alt={`${cover.artist} — ${cover.title}`}
                  className={styles.runnerImage}
                  fallback={<Music size={22} aria-hidden />}
                />
                <span className={styles.coverInnerRim} aria-hidden />
                <span className={styles.runnerRankBadge}>#{idx + 2}</span>
              </div>
              <div className={styles.runnerMeta}>
                <span className={styles.runnerTitle} title={cover.title}>
                  {displayTrackTitle(cover.title)}
                </span>
                <span className={styles.runnerArtist} title={cover.artist}>
                  {cover.artist}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Orbit Shelf: Tracks 4-10 (Curated Archive) ──────────────── */}
      {orbitCovers.length > 0 && (
        <div className={styles.orbitShelf} role="region" aria-label={`Other notable tracks of ${year}`}>
          <div className={styles.orbitHeader}>
            <span className={styles.orbitEyebrow}>Traces in orbit</span>
            <span className={styles.orbitSub}>{orbitCovers.length} more tracks completing the top 10</span>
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
      {anyStory ? (
      <div className={styles.storyRow} role="region" aria-label={`${year} listening character`}>
        {/* Circadian */}
        {gosterCircadian ? (
        <div className={styles.storyCard}>
          <div className={styles.storyIconBadge}>
            <Moon size={16} className={styles.storyIcon} aria-hidden />
          </div>
          <div className={styles.storyContent}>
            <span className={styles.storyLabel}>Circadian rhythm</span>
            <p className={styles.storyText}>
              {circadianMetni ??
                (nightPercent > 60
                  ? `The nights were yours. Most of your listening happened after dark (${nightPercent}%), and ${circadian.peakHour}:00 was the hour you kept coming back to.`
                  : `You kept daylight hours. Your listening followed the sun (${dayPercent}%), peaking around ${circadian.peakHour}:00.`)}
            </p>
          </div>
        </div>
        ) : null}

        {/* Comet */}
        {gosterComet ? (
          <div className={styles.storyCard}>
            <div className={styles.storyIconBadge}>
              <Flame size={16} className={styles.storyIcon} aria-hidden />
            </div>
            <div className={styles.storyContent}>
              <span className={styles.storyLabel}>Orbital obsession</span>
              <p className={styles.storyText}>
                {cometMetni ?? (
                  <>
                    Sometimes a song won’t let you go. <strong>{displayTrackTitle(comet!.title)}</strong> was exactly that — you rewound it {comet!.plays} times in just {comet!.spanDays} days.
                  </>
                )}
              </p>
            </div>
          </div>
        ) : null}

        {/* Pillar */}
        {gosterPillar ? (
          <div className={styles.storyCard}>
            <div className={styles.storyIconBadge}>
              <Anchor size={16} className={styles.storyIcon} aria-hidden />
            </div>
            <div className={styles.storyContent}>
              <span className={styles.storyLabel}>A shelter in time</span>
              <p className={styles.storyText}>
                {pillarMetni ?? (
                  <>
                    One song stayed with you all year: <strong>{displayTrackTitle(pillar!.title)}</strong>. You came back to it {pillar!.plays} times across {pillar!.activeMonths} months.
                  </>
                )}
              </p>
            </div>
          </div>
        ) : null}
      </div>
      ) : null}
    </div>
  )
})
