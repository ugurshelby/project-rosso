'use client'

import Link from 'next/link'
import { Music } from 'lucide-react'
import type { ObsessionTopology, RejectionSignature, YearPalette } from '@/lib/journey/types'
import { CoverArt, sizedUrl } from '@/components/media/cover-art'
import { displayTrackTitle } from '@/lib/journey/display-title'
import styles from './obsession-topology-widget.module.css'

interface ObsessionTopologyWidgetProps {
  year: number
  obsession: ObsessionTopology
  rejection: RejectionSignature
  palette: YearPalette
}

export function ObsessionTopologyWidget({
  year,
  obsession,
  rejection,
  palette,
}: ObsessionTopologyWidgetProps) {
  const comets = obsession.comets || []
  const pillars = obsession.pillars || []
  const talismans = rejection.talismanTracks || []

  if (comets.length === 0 && pillars.length === 0 && talismans.length === 0) {
    return null
  }

  return (
    <div
      className={styles.container}
      style={
        {
          '--y-glow': palette.glow,
          '--y-accent': palette.accent,
        } as React.CSSProperties
      }
    >
      <div className={styles.dualGrid}>
        {/* Comets Panel */}
        {comets.length > 0 && (
          <div className={styles.panel}>
            <h4 className={styles.sectionTitle}>Comets</h4>
            <p className={styles.sectionSubtitle}>Flash Obsessions · {comets.length} tracks</p>
            <ul className={styles.cometList}>
              {comets.slice(0, 4).map((c) => (
                <li key={c.trackId}>
                  <Link href={`/track/${c.trackId}`} className={styles.cometItem}>
                    <div className={styles.cometTail} aria-hidden />
                    <div className={styles.cometArtWrap}>
                      <CoverArt
                        kind="track"
                        id={c.trackId}
                        src={c.imageUrl ? sizedUrl(c.imageUrl, 80) : null}
                        size={40}
                        alt={c.title}
                        fallback={
                          <span className={styles.fallbackIcon}>
                            <Music size={16} strokeWidth={1.5} />
                          </span>
                        }
                      />
                    </div>
                    <div className={styles.trackInfo}>
                      <p className={styles.trackTitle}>{displayTrackTitle(c.title)}</p>
                      <p className={styles.trackArtist}>{c.artist}</p>
                    </div>
                    <span className={styles.cometKurtosis}>
                      {c.plays} plays · {c.spanDays}d burst
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Pillars Panel */}
        {pillars.length > 0 && (
          <div className={styles.panel}>
            <h4 className={styles.sectionTitle}>Pillars</h4>
            <p className={styles.sectionSubtitle}>Enduring Anchors · {pillars.length} tracks</p>
            <ul className={styles.pillarList}>
              {pillars.slice(0, 4).map((p) => (
                <li key={p.trackId}>
                  <Link href={`/track/${p.trackId}`} className={styles.pillarItem}>
                    <div className={styles.pillarColumn} aria-hidden />
                    <div className={styles.cometArtWrap}>
                      <CoverArt
                        kind="track"
                        id={p.trackId}
                        src={p.imageUrl ? sizedUrl(p.imageUrl, 80) : null}
                        size={40}
                        alt={p.title}
                        fallback={
                          <span className={styles.fallbackIcon}>
                            <Music size={16} strokeWidth={1.5} />
                          </span>
                        }
                      />
                    </div>
                    <div className={styles.trackInfo}>
                      <p className={styles.trackTitle}>{displayTrackTitle(p.title)}</p>
                      <p className={styles.trackArtist}>{p.artist}</p>
                    </div>
                    <span className={styles.pillarBadge}>
                      {p.activeMonths} mo · {Math.round((p.skipRate || 0) * 100)}% skip
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Talisman Tracks Strip */}
      {talismans.length > 0 && (
        <div className={styles.talismanStrip}>
          <div>
            <h4 className={styles.sectionTitle}>Talisman Sanctuary</h4>
            <p className={styles.sectionSubtitle}>
              Zero Skip Signature · Tracks with &gt;25 plays and 0.0% skips
            </p>
          </div>
          <div className={styles.talismanGrid}>
            {talismans.slice(0, 6).map((t) => (
              <Link key={t.trackId} href={`/track/${t.trackId}`} className={styles.talismanCard}>
                <div className={styles.talismanShield} aria-hidden>
                  ✓
                </div>
                <div className={styles.trackInfo}>
                  <p className={styles.trackTitle}>{displayTrackTitle(t.title)}</p>
                  <span className={styles.talismanPlays}>{t.plays} unskipped plays</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
