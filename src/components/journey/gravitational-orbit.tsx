'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import type { JourneyCover, YearPalette } from '@/lib/journey/types'
import { formatMinutes } from '@/components/catalog/listening-stats'
import { CoverArt, sizedUrl } from '@/components/media/cover-art'
import { displayTrackTitle } from '@/lib/journey/display-title'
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
  playCount,
  palette,
}: GravitationalOrbitProps) {
  const [inspected, setInspected] = useState<OrbitNode | null>(null)

  // Map top tracks into planetary orbit nodes
  const nodes = useMemo<OrbitNode[]>(() => {
    if (!covers || covers.length === 0) return []

    const candidates = covers.slice(0, 10)
    const maxPlays = Math.max(...candidates.map((c) => c.plays || 1), 1)

    // Orbital shell radii (px)
    const radii = [80, 140, 205, 260]

    return candidates.map((cover, i) => {
      // Orbital shell assignment:
      // Index 0, 1 -> innermost roots (lowest R)
      // High discovery -> shifted toward outer shells (recency distance)
      const ringIndex = Math.min(3, Math.floor((i / candidates.length) * 4))
      const radius = radii[ringIndex] ?? 140

      // Distribute angles evenly with pseudo-golden ratio step to avoid clustering
      const angleDeg = (i * 137.5 + (ringIndex * 45)) % 360

      // Planetary mass proportional to square root of plays
      const playRatio = Math.max(0.1, (cover.plays || 1) / maxPlays)
      const massPx = Math.round(28 + Math.sqrt(playRatio) * 26)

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
  }, [covers, discoveryRate])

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
    >
      <div className={styles.orbitBackdrop} aria-hidden />

      {/* Concentric orbital guide rings */}
      <div className={`${styles.ring} ${styles.ring1}`} aria-hidden />
      <div className={`${styles.ring} ${styles.ring2}`} aria-hidden />
      <div className={`${styles.ring} ${styles.ring3}`} aria-hidden />
      <div className={`${styles.ring} ${styles.ring4}`} aria-hidden />

      {/* Central User Sun / Listening Core */}
      <div className={styles.userCore} tabIndex={0} aria-label="Listening Core">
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

        return (
          <div
            key={ringIdx}
            className={`${styles.orbitTrack} ${animClass}`}
            style={{
              width: `${(ringNodes[0]?.radiusPx ?? 140) * 2}px`,
              height: `${(ringNodes[0]?.radiusPx ?? 140) * 2}px`,
            }}
          >
            {ringNodes.map((node) => {
              const rad = (node.angleDeg * Math.PI) / 180
              const cx = 50 + 50 * Math.cos(rad)
              const cy = 50 + 50 * Math.sin(rad)

              return (
                <div
                  key={node.cover.trackId}
                  className={styles.planetWrap}
                  style={{
                    left: `${cx}%`,
                    top: `${cy}%`,
                  }}
                >
                  <Link
                    href={`/track/${node.cover.trackId}`}
                    className={styles.planet}
                    style={{
                      width: `${node.massPx}px`,
                      height: `${node.massPx}px`,
                    }}
                    onMouseEnter={() => setInspected(node)}
                    onMouseLeave={() => setInspected(null)}
                    onFocus={() => setInspected(node)}
                    onBlur={() => setInspected(null)}
                    aria-label={`${node.cover.title} by ${node.cover.artist}`}
                  >
                    <CoverArt
                      kind="track"
                      id={node.cover.trackId}
                      src={node.cover.imageUrl ? sizedUrl(node.cover.imageUrl, 128) : null}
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
                  </Link>
                </div>
              )
            })}
          </div>
        )
      })}

      {/* Floating Planet Inspector HUD */}
      {inspected && (
        <div className={styles.inspectorCard} role="status">
          <div>
            <p className={styles.inspectorTitle}>{displayTrackTitle(inspected.cover.title)}</p>
            <p className={styles.inspectorArtist}>{inspected.cover.artist}</p>
          </div>
          <span className={styles.inspectorBadge}>
            {inspected.isFreshDiscovery ? 'Discovery Orbit' : 'Anchor Root'} · {inspected.cover.plays} plays
          </span>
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
