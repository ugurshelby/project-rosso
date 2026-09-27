'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { X, ExternalLink } from 'lucide-react'
import type { JourneyCover, YearPalette } from '@/lib/journey/types'
import { formatMinutes } from '@/components/catalog/listening-stats'
import { CoverArt, sizedUrl } from '@/components/media/cover-art'
import { displayTrackTitle } from '@/lib/journey/display-title'
import { useT } from '@/lib/i18n/provider'
import styles from './gravitational-orbit.module.css'

interface GravitationalOrbitProps {
  year: number
  covers: JourneyCover[]
  discoveryRate: number
  totalMinutes: number
  playCount: number
  palette: YearPalette
}

interface OrbitNode {
  cover: JourneyCover
  ringIndex: number // 0, 1, 2, 3
  radiusPx: number
  angleDeg: number
  massPx: number
  isFreshDiscovery: boolean
}

export function GravitationalOrbit({
  year,
  covers,
  discoveryRate,
  totalMinutes,
  playCount: _playCount,
  palette,
}: GravitationalOrbitProps) {
  const [inspected, setInspected] = useState<OrbitNode | null>(null)
  const [isMobile, setIsMobile] = useState(false)
  const { t } = useT()

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 640px)')
    const update = () => setIsMobile(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  // Map top tracks into planetary orbit nodes with responsive shell radii
  const nodes = useMemo<OrbitNode[]>(() => {
    if (!covers || covers.length === 0) return []

    const candidates = covers.slice(0, 10)
    const maxPlays = Math.max(...candidates.map((c) => c.plays || 1), 1)

    // Orbital shell radii (px): generous spacing for prominent album covers
    const radii = isMobile
      ? [52, 94, 136, 174]
      : [88, 152, 214, 274]

    return candidates.map((cover, i) => {
      // Orbital shell assignment:
      // Index 0, 1 -> innermost roots (lowest R)
      // High discovery -> shifted toward outer shells
      const ringIndex = Math.min(3, Math.floor((i / candidates.length) * 4))
      const radius = radii[ringIndex] ?? (isMobile ? 94 : 152)

      // Distribute angles evenly with pseudo-golden ratio step to avoid clustering
      const angleDeg = (i * 137.5 + (ringIndex * 45)) % 360

      // Planetary mass proportional to square root of plays - prominent, generous covers!
      const playRatio = Math.max(0.15, (cover.plays || 1) / maxPlays)
      const massPx = isMobile
        ? Math.round(38 + Math.sqrt(playRatio) * 26) // 38px to 64px on mobile
        : Math.round(54 + Math.sqrt(playRatio) * 40) // 54px to 94px on desktop

      const isFreshDiscovery = ringIndex >= 2 && discoveryRate >= 0.4

      return {
        cover,
        ringIndex,
        radiusPx: radius,
        angleDeg,
        massPx,
        isFreshDiscovery,
      }
    })
  }, [covers, discoveryRate, isMobile])

  return (
    <div
      className={styles.orbitStage}
      style={
        {
          '--y-primary': palette.primary,
          '--y-glow': palette.glow,
          '--y-accent': palette.accent,
          '--y-deep': palette.deep,
        } as React.CSSProperties
      }
      aria-label={`Artist Solar System for ${year}`}
      onClick={(e) => {
        // Dismiss inspection if tapping empty space
        if (e.target === e.currentTarget) setInspected(null)
      }}
    >
      <div className={styles.orbitBackdrop} aria-hidden />

      {/* Concentric orbital guide rings */}
      <div className={`${styles.ring} ${styles.ring1}`} aria-hidden />
      <div className={`${styles.ring} ${styles.ring2}`} aria-hidden />
      <div className={`${styles.ring} ${styles.ring3}`} aria-hidden />
      <div className={`${styles.ring} ${styles.ring4}`} aria-hidden />

      {/* Central User Sun / Listening Core */}
      <div
        className={styles.userCore}
        tabIndex={0}
        aria-label="Listening Core"
        onClick={() => setInspected(null)}
      >
        <span className={styles.coreLabel}>Core</span>
        <span className={styles.coreSub}>{year}</span>
      </div>

      {/* Rotating orbital shells */}
      {[0, 1, 2, 3].map((ringIdx) => {
        const ringNodes = nodes.filter((n) => n.ringIndex === ringIdx)
        if (ringNodes.length === 0) return null

        const animClass =
          ringIdx === 0
            ? styles.orbitTrackAnim1
            : ringIdx === 1
            ? styles.orbitTrackAnim2
            : ringIdx === 2
            ? styles.orbitTrackAnim3
            : styles.orbitTrackAnim4

        const trackRadius = ringNodes[0]?.radiusPx ?? (isMobile ? 78 : 130)

        return (
          <div
            key={ringIdx}
            className={`${styles.orbitTrack} ${animClass}`}
            style={{
              width: `${trackRadius * 2}px`,
              height: `${trackRadius * 2}px`,
            }}
          >
            {ringNodes.map((node) => {
              const rad = (node.angleDeg * Math.PI) / 180
              const cx = 50 + 50 * Math.cos(rad)
              const cy = 50 + 50 * Math.sin(rad)
              const isSelected = inspected?.cover.trackId === node.cover.trackId

              const counterClass =
                node.ringIndex === 0
                  ? styles.planetCounter1
                  : node.ringIndex === 1
                  ? styles.planetCounter2
                  : node.ringIndex === 2
                  ? styles.planetCounter3
                  : styles.planetCounter4

              return (
                <div
                  key={node.cover.trackId}
                  className={styles.planetWrap}
                  style={{
                    left: `${cx}%`,
                    top: `${cy}%`,
                  }}
                >
                  <button
                    type="button"
                    className={`${styles.planet} ${counterClass} ${isSelected ? styles.planetSelected : ''}`}
                    style={{
                      width: `${node.massPx}px`,
                      height: `${node.massPx}px`,
                    }}
                    onClick={(e) => {
                      e.stopPropagation()
                      setInspected(isSelected ? null : node)
                    }}
                    onMouseEnter={() => {
                      if (!isMobile) setInspected(node)
                    }}
                    onMouseLeave={() => {
                      if (!isMobile) setInspected(null)
                    }}
                    onFocus={() => setInspected(node)}
                    aria-label={`${node.cover.title} by ${node.cover.artist}`}
                    aria-pressed={isSelected}
                  >
                    <CoverArt
                      kind="track"
                      id={node.cover.trackId}
                      src={node.cover.imageUrl ? sizedUrl(node.cover.imageUrl, 160) : null}
                      size={node.massPx}
                      alt={node.cover.title}
                      className={styles.planetArt}
                      fallback={
                        <span className={styles.planetFallback}>
                          {node.cover.title.charAt(0)}
                        </span>
                      }
                    />
                    <span className={styles.planetGlow} aria-hidden />
                  </button>
                </div>
              )
            })}
          </div>
        )
      })}

      {/* Floating Planet Inspector HUD / Mobile Glass Pill */}
      {inspected && (
        <div className={styles.inspectorCard} role="status">
          <div className={styles.inspectorThumb}>
            <CoverArt
              kind="track"
              id={inspected.cover.trackId}
              src={inspected.cover.imageUrl ? sizedUrl(inspected.cover.imageUrl, 80) : null}
              size={36}
              alt={inspected.cover.title}
              fallback={<span>♪</span>}
            />
          </div>
          <div className={styles.inspectorMeta}>
            <p className={styles.inspectorTitle}>{displayTrackTitle(inspected.cover.title)}</p>
            <p className={styles.inspectorArtist}>{inspected.cover.artist}</p>
            <div className={styles.inspectorBadgeRow}>
              <span className={styles.inspectorBadge}>
                {inspected.isFreshDiscovery ? 'Discovery Orbit' : 'Anchor Root'}
              </span>
              <span className={styles.inspectorPlays}>{inspected.cover.plays} plays</span>
            </div>
          </div>
          <div className={styles.inspectorActions}>
            <Link
              href={`/track/${inspected.cover.trackId}`}
              className={styles.inspectorLink}
              aria-label={t('journey.orbit.viewTrack')}
            >
              <ExternalLink size={14} />
            </Link>
            <button
              type="button"
              className={styles.inspectorClose}
              onClick={() => setInspected(null)}
              aria-label={t('journey.orbit.closeDetails')}
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {nodes.length === 0 && (
        <div className={styles.nascentOrbitNotice}>
          <span>Nascent Orbit · Awaiting Discoveries</span>
        </div>
      )}

      {/* HUD footer readout */}
      <div className={styles.orbitHud}>
        <div className={styles.hudMetric}>
          <span className={styles.hudLabel}>Gravitational Pull</span>
          <span className={styles.hudValue}>{formatMinutes(totalMinutes)}</span>
        </div>
        <div className={styles.hudMetric} style={{ textAlign: 'right' }}>
          <span className={styles.hudLabel}>Orbital Expansion</span>
          <span className={styles.hudValue}>{Math.round(discoveryRate * 100)}% new</span>
        </div>
      </div>
    </div>
  )
}
