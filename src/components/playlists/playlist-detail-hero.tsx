'use client'

import { useMemo } from 'react'
import { ExternalLink, MoreHorizontal, RefreshCw } from 'lucide-react'
import type { CSSProperties } from 'react'
import { ActionMenu } from '@/components/ui/action-menu/action-menu'
import type { MenuAction } from '@/components/ui/action-menu/types'
import { PlaylistCoverFallback } from './playlist-cover-fallback'
import { CoverArt } from '@/components/media/cover-art'
import { getPlaylistExternalUrl, platformConfig } from '@/lib/platforms'
import { useCoverPalette } from '@/hooks/use-cover-palette'
import type { Platform } from '@rosso/shared-types'
import styles from './playlist-detail.module.css'

export interface PlaylistDetailHeroProps {
  id: string
  name: string
  description: string | null
  coverUrl: string | null
  platform: Platform
  trackCount: number | null
  /** Playlist_tracks.duration_ms toplamı — bilinmiyorsa (hiç track/duration yoksa) null. */
  totalDurationMs: number | null
  syncedAt: string | null
  platformId: string | null
  syncEnabled: boolean
  /** Taşı eylemi için — kaynak dışında bağlı platform varsa düğme çıkar. */
  connectedPlatforms: Platform[]
}

const NF = new Intl.NumberFormat('tr-TR')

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

/** Toplam süreyi insan diline çevirir: 565 dk → "9s 25dk" (catalog-detail'in
    `formatMinutes`'ı ile aynı kural — hero'ya özel küçük kopya, modüller
    arası bağımlılık yaratmamak için). */
function formatTotalDuration(ms: number): string {
  const totalMinutes = Math.round(ms / 60000)
  if (totalMinutes < 60) return `${NF.format(totalMinutes)} dk`
  const h = Math.floor(totalMinutes / 60)
  const m = totalMinutes % 60
  return m === 0 ? `${NF.format(h)} sa` : `${NF.format(h)}s ${m}dk`
}

/** Spotify'daki gibi tek satırlık, hep görünen metadata — açıklama varsa bile
    gizlenmez (eskiden açıklama varsa şarkı/süre bilgisi hiç gösterilmiyordu). */
function buildMetaLine(
  trackCount: number | null,
  totalDurationMs: number | null,
  platform: Platform,
): string {
  const platformLabel = platformConfig[platform]?.label ?? platform
  const parts: string[] = []
  if (trackCount != null) parts.push(`${NF.format(trackCount)} şarkı`)
  if (totalDurationMs) parts.push(formatTotalDuration(totalDurationMs))
  parts.push(platformLabel)
  return parts.join(' · ')
}

export function PlaylistDetailHero({
  id,
  name,
  description,
  coverUrl,
  platform,
  trackCount,
  totalDurationMs,
  syncedAt,
  platformId,
  syncEnabled,
  connectedPlatforms,
}: PlaylistDetailHeroProps) {
  const externalUrl = getPlaylistExternalUrl(platform, platformId)
  const platformLabel = platformConfig[platform]?.label ?? platform
  const metaLine = buildMetaLine(trackCount, totalDurationMs, platform)
  const trimmedDescription = description?.trim() || null

  // Kapak yalnız `coverUrl` (DB'den hazır) varsa örneklenir — lazy CoverArt
  // yolunda gerçek URL parent'a hiç gelmediği için o durumda varsayılan
  // gradient'e (--color-bg-elevated) düşülür.
  const palette = useCoverPalette(coverUrl)
  const heroStyle = {
    ...(palette.dominant ? { '--hero-color': palette.dominant } : {}),
    ...(palette.muted ? { '--hero-color-muted': palette.muted } : {}),
  } as CSSProperties

  const heroMenuActions = useMemo<MenuAction[]>(
    () => [
      {
        id: 'sync-settings',
        label: 'Senkronizasyon ayarları',
        onSelect: openSyncPanel,
      },
      ...(syncedAt
        ? [
            {
              id: 'synced-at',
              kind: 'meta' as const,
              label: `Son güncelleme: ${formatSyncedAt(syncedAt)}`,
            },
          ]
        : []),
      {
        id: 'sync-status',
        kind: 'meta',
        label: syncEnabled ? 'Senkron aktif' : 'Senkron pasif',
      },
    ],
    [syncEnabled, syncedAt],
  )

  return (
    <header className={styles.hero} style={heroStyle}>
      {/* Tam-kenar zemin — `.heroStage`in DIŞINDA duruyor çünkü stage'in
          `overflow:hidden`i (kapak görseli için) onu `.content` sütununa
          kırpardı. Bkz. playlist-detail.module.css `.heroBleed` yorumu. */}
      <div className={styles.heroBleed} aria-hidden />
      <div className={styles.heroStage}>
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
        <div className={styles.heroInfo}>
          <span className={styles.heroEyebrow}>Çalma listesi</span>
          <h1 className={styles.heroTitle}>{name}</h1>
          {trimmedDescription && (
            <p className={styles.heroDescription}>{trimmedDescription}</p>
          )}
          <p className={styles.heroMeta}>{metaLine}</p>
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

          <ActionMenu
            actions={heroMenuActions}
            triggerLabel="Daha fazla seçenek"
            sheetTitle="Playlist seçenekleri"
          >
            {({ ref, onClick, longPressHandlers, ...aria }) => (
              <button
                ref={ref}
                type="button"
                className={styles.heroActionSecondary}
                onClick={onClick}
                {...longPressHandlers}
                {...aria}
              >
                <MoreHorizontal size={18} strokeWidth={1.75} aria-hidden />
              </button>
            )}
          </ActionMenu>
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
