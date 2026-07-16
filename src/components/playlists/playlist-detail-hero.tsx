'use client'

import { ExternalLink, MoreHorizontal, RefreshCw } from 'lucide-react'
import { PlaylistCoverFallback } from './playlist-cover-fallback'
import { PlaylistDetailActions } from './playlist-detail-actions'
import { CoverArt } from '@/components/media/cover-art'
import { getPlaylistExternalUrl, platformConfig } from '@/lib/platforms'
import type { Platform } from '@rosso/shared-types'
import styles from './playlist-detail.module.css'

export interface PlaylistDetailHeroProps {
  id: string
  name: string
  description: string | null
  coverUrl: string | null
  platform: Platform
  trackCount: number | null
  syncedAt: string | null
  platformId: string | null
  syncEnabled: boolean
  /** Taşı eylemi için — kaynak dışında bağlı platform varsa düğme çıkar. */
  connectedPlatforms: Platform[]
}

function formatSyncedAt(iso: string): string {
  return new Date(iso).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function openSyncPanel(): void {
  const el = document.getElementById('playlist-sync-panel')
  if (el instanceof HTMLDetailsElement) {
    el.open = true
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }
}

function buildContextLine(
  description: string | null,
  trackCount: number | null,
  platform: Platform,
): string {
  if (description?.trim()) return description.trim()
  const platformLabel = platformConfig[platform]?.label ?? platform
  const countPart =
    trackCount != null ? `${trackCount} şarkı` : 'Şarkı listesi'
  return `${countPart} · ${platformLabel}`
}

export function PlaylistDetailHero({
  id,
  name,
  description,
  coverUrl,
  platform,
  trackCount,
  syncedAt,
  platformId,
  syncEnabled,
  connectedPlatforms,
}: PlaylistDetailHeroProps) {
  const externalUrl = getPlaylistExternalUrl(platform, platformId)
  const platformLabel = platformConfig[platform]?.label ?? platform
  const contextLine = buildContextLine(description, trackCount, platform)

  return (
    <header className={styles.hero}>
      <div className={styles.heroCoverFull}>
        {coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={coverUrl} alt="" className={styles.heroCoverImg} />
        ) : (
          /* size=640: kapak şeridi tam genişlikte (~1300px'e kadar) uzuyor.
             Küçük boyut istemek Spotify'ın 300px'lik görselini seçtirir ve
             4× büyütülünce bulanıklaşır. */
          <CoverArt
            kind="playlist"
            id={id}
            size={640}
            alt=""
            className={styles.heroCoverArtFill}
            fallback={
              <PlaylistCoverFallback
                platform={platform}
                iconSize={48}
                variant="hero"
              />
            }
          />
        )}
        <div className={styles.heroOverlay}>
          <h1 className={styles.heroTitle}>{name}</h1>
          <p className={styles.heroContext}>{contextLine}</p>
        </div>
      </div>

      <div className={styles.heroActionStrip}>
        <div className={styles.heroActionsLeft}>
          <button
            type="button"
            className={styles.heroActionSecondary}
            onClick={openSyncPanel}
            aria-label={
              syncEnabled
                ? 'Senkronizasyon ayarlarını aç (aktif)'
                : 'Senkronizasyon ayarlarını aç'
            }
            aria-controls="playlist-sync-panel"
          >
            <RefreshCw size={18} strokeWidth={1.75} aria-hidden />
            <span className={styles.heroActionSecondaryLabel}>
              {syncEnabled ? 'Senkron' : 'Senkron'}
            </span>
          </button>

          {/* Taşıma artık ayrı sayfa değil, buradan açılan panel (Efendim'in isteği). */}
          <PlaylistDetailActions
            playlist={{ id, name, platform, track_count: trackCount }}
            connectedPlatforms={connectedPlatforms}
          />

          <details className={styles.heroMenu}>
            <summary
              className={styles.heroActionSecondary}
              aria-label="Daha fazla seçenek"
            >
              <MoreHorizontal size={18} strokeWidth={1.75} aria-hidden />
            </summary>
            <div className={styles.heroMenuPanel} role="menu">
              <button
                type="button"
                role="menuitem"
                className={styles.heroMenuItem}
                onClick={openSyncPanel}
              >
                Senkronizasyon ayarları
              </button>
              {syncedAt && (
                <p className={styles.heroMenuMeta}>
                  Son güncelleme: {formatSyncedAt(syncedAt)}
                </p>
              )}
              <p className={styles.heroMenuMeta}>
                {syncEnabled ? 'Senkron aktif' : 'Senkron pasif'}
              </p>
            </div>
          </details>
        </div>

        <div className={styles.heroActionsRight}>
          {externalUrl ? (
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.heroActionPrimary}
              aria-label={`${platformLabel} platformunda aç`}
            >
              <ExternalLink size={22} strokeWidth={2} aria-hidden />
            </a>
          ) : (
            <button
              type="button"
              className={styles.heroActionPrimary}
              onClick={openSyncPanel}
              aria-label="Senkronizasyonu yapılandır"
              aria-controls="playlist-sync-panel"
            >
              <RefreshCw size={22} strokeWidth={2} aria-hidden />
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
