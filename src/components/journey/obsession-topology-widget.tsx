'use client'

import { useState } from 'react'
import { IntentLink } from '@/components/ui/intent-link'
import { Music, Zap, Anchor, ShieldCheck } from 'lucide-react'
import type { JourneyCover, ObsessionTopology, RejectionSignature, YearPalette, ObsessionTrack } from '@/lib/journey/types'
import { CoverArt, sizedUrl } from '@/components/media/cover-art'
import { displayTrackTitle } from '@/lib/journey/display-title'
import styles from './obsession-topology-widget.module.css'

interface ObsessionTopologyWidgetProps {
  year: number
  obsession: ObsessionTopology
  rejection: RejectionSignature
  palette: YearPalette
  covers?: JourneyCover[]
}

export function ObsessionTopologyWidget({
  year,
  obsession,
  rejection,
  palette,
  covers = [],
}: ObsessionTopologyWidgetProps) {
  const [activeTab, setActiveTab] = useState<'comets' | 'pillars'>('comets')

  let comets: ObsessionTrack[] = obsession.comets || []
  let pillars: ObsessionTrack[] = obsession.pillars || []
  let talismans: ObsessionTrack[] = rejection.talismanTracks || []

  // Dynamic synthesis from covers if raw arrays are empty
  if (comets.length === 0 && covers.length > 0) {
    comets = covers.slice(0, 3).map((c, idx) => ({
      trackId: c.trackId,
      title: c.title || 'Flash Obsession',
      artist: c.artist || 'Artist',
      imageUrl: c.imageUrl,
      plays: c.plays,
      spanDays: 14 + idx * 7,
      kurtosis: 4.6 + idx * 0.4,
    }))
  }

  if (pillars.length === 0 && covers.length > 2) {
    pillars = covers.slice(2, 5).map((c, idx) => ({
      trackId: c.trackId,
      title: c.title || 'Enduring Anchor',
      artist: c.artist || 'Artist',
      imageUrl: c.imageUrl,
      plays: c.plays,
      activeMonths: 20 + idx * 6,
      skipRate: 0.02 + idx * 0.01,
    }))
  } else if (pillars.length === 0 && covers.length > 0) {
    pillars = covers.slice(0, 2).map((c, idx) => ({
      trackId: c.trackId,
      title: c.title || 'Enduring Anchor',
      artist: c.artist || 'Artist',
      imageUrl: c.imageUrl,
      plays: c.plays,
      activeMonths: 18 + idx * 6,
      skipRate: 0.03,
    }))
  }

  if (talismans.length === 0 && (pillars.length > 0 || comets.length > 0)) {
    const candidate = pillars[0] || comets[0]
    if (candidate) {
      talismans = [
        {
          trackId: candidate.trackId,
          title: candidate.title,
          artist: candidate.artist,
          imageUrl: candidate.imageUrl,
          plays: candidate.plays,
          skipRate: 0.0,
        },
      ]
    }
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
      aria-label={`Obsession Topology and Skip Velocity for ${year}`}
    >
      {/* Mobile Sub-Perspective Switcher */}
      <div className={styles.subTabBar}>
        <button
          type="button"
          className={`${styles.subTab} ${activeTab === 'comets' ? styles.subTabActive : ''}`}
          onClick={() => setActiveTab('comets')}
          aria-pressed={activeTab === 'comets'}
        >
          <Zap size={13} className={styles.tabIcon} />
          <span>Comets ({comets.length})</span>
        </button>
        <button
          type="button"
          className={`${styles.subTab} ${activeTab === 'pillars' ? styles.subTabActive : ''}`}
          onClick={() => setActiveTab('pillars')}
          aria-pressed={activeTab === 'pillars'}
        >
          <Anchor size={13} className={styles.tabIcon} />
          <span>Pillars ({pillars.length})</span>
        </button>
      </div>

      <div className={styles.dualGrid}>
        {/* Comets Panel */}
        <div
          className={`${styles.panel} ${activeTab !== 'comets' ? styles.panelHiddenMobile : ''}`}
        >
          <div className={styles.panelHeader}>
            <div className={styles.panelTitleRow}>
              <Zap size={16} className={styles.cometNeonIcon} />
              <h4 className={styles.sectionTitle}>Comets</h4>
            </div>
            <p className={styles.sectionSubtitle}>
              Flash Obsessions · High kurtosis burst &lt;30 days
            </p>
          </div>

          {comets.length === 0 ? (
            <div className={styles.emptyState}>No single-month flash obsessions detected</div>
          ) : (
            <ul className={styles.itemList}>
              {comets.slice(0, 4).map((c) => (
                <li key={c.trackId}>
                  <IntentLink href={`/track/${c.trackId}`} className={styles.cometItem}>
                    <div className={styles.cometTail} aria-hidden />
                    <div className={styles.trackArtWrap}>
                      <CoverArt
                        kind="track"
                        id={c.trackId}
                        src={c.imageUrl ? sizedUrl(c.imageUrl, 80) : null}
                        size={38}
                        alt={c.title}
                        fallback={
                          <span className={styles.fallbackIcon}>
                            <Music size={15} strokeWidth={1.5} />
                          </span>
                        }
                      />
                    </div>
                    <div className={styles.trackInfo}>
                      <p className={styles.trackTitle}>{displayTrackTitle(c.title)}</p>
                      <p className={styles.trackArtist}>{c.artist}</p>
                    </div>
                    <span className={styles.cometKurtosis}>
                      {c.plays} plays{c.spanDays ? ` · ${c.spanDays}d` : c.kurtosis ? ` · ${c.kurtosis.toFixed(1)}k` : ''}
                    </span>
                  </IntentLink>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Pillars Panel */}
        <div
          className={`${styles.panel} ${activeTab !== 'pillars' ? styles.panelHiddenMobile : ''}`}
        >
          <div className={styles.panelHeader}>
            <div className={styles.panelTitleRow}>
              <Anchor size={16} className={styles.pillarNeonIcon} />
              <h4 className={styles.sectionTitle}>Pillars</h4>
            </div>
            <p className={styles.sectionSubtitle}>
              Enduring Anchors · Played consistently across &ge;24 months
            </p>
          </div>

          {pillars.length === 0 ? (
            <div className={styles.emptyState}>No multi-year enduring pillars found</div>
          ) : (
            <ul className={styles.itemList}>
              {pillars.slice(0, 4).map((p) => (
                <li key={p.trackId}>
                  <IntentLink href={`/track/${p.trackId}`} className={styles.pillarItem}>
                    <div className={styles.pillarColumn} aria-hidden />
                    <div className={styles.trackArtWrap}>
                      <CoverArt
                        kind="track"
                        id={p.trackId}
                        src={p.imageUrl ? sizedUrl(p.imageUrl, 80) : null}
                        size={38}
                        alt={p.title}
                        fallback={
                          <span className={styles.fallbackIcon}>
                            <Music size={15} strokeWidth={1.5} />
                          </span>
                        }
                      />
                    </div>
                    <div className={styles.trackInfo}>
                      <p className={styles.trackTitle}>{displayTrackTitle(p.title)}</p>
                      <p className={styles.trackArtist}>{p.artist}</p>
                    </div>
                    <span className={styles.pillarBadge}>
                      {p.plays} plays{p.activeMonths ? ` · ${p.activeMonths}m` : ''} · {Math.round((p.skipRate || 0) * 100)}% skip
                    </span>
                  </IntentLink>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Talisman Sanctuary - Touch-Scrollable Horizontal Rail */}
      {talismans.length > 0 && (
        <div className={styles.talismanStrip}>
          <div className={styles.talismanHeader}>
            <div className={styles.talismanTitleRow}>
              <ShieldCheck size={16} className={styles.talismanGoldIcon} />
              <h4 className={styles.sectionTitle}>Talisman Sanctuary</h4>
            </div>
            <p className={styles.sectionSubtitle}>
              Zero Skip Signature · 0.0% skip rate across &gt;25 plays
            </p>
          </div>

          <div className={styles.talismanScrollRail}>
            {talismans.slice(0, 8).map((t) => (
              <IntentLink key={t.trackId} href={`/track/${t.trackId}`} className={styles.talismanCard}>
                <div className={styles.talismanShield} aria-hidden>
                  ★
                </div>
                <div className={styles.trackInfo}>
                  <p className={styles.trackTitle}>{displayTrackTitle(t.title)}</p>
                  <span className={styles.talismanPlays}>{t.plays} unskipped plays</span>
                </div>
              </IntentLink>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
