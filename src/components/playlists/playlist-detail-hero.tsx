import { ExternalLink } from 'lucide-react'
import { PlaylistCoverFallback } from './playlist-cover-fallback'
import { CoverArt } from '@/components/media/cover-art'
import { PlatformBadge } from '@/components/ui/badge'
import { getPlaylistExternalUrl } from '@/lib/platforms'
import type { Platform } from '@/types/database'
import { cn } from '@/lib/cn'
import buttonStyles from '@/components/ui/button.module.css'
import { SyncSummaryTrigger } from './sync-panel-accordion'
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
}

function formatSyncedAt(iso: string): string {
  return new Date(iso).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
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
}: PlaylistDetailHeroProps) {
  const externalUrl = getPlaylistExternalUrl(platform, platformId)

  return (
    <header className={styles.hero}>
      <div className={styles.heroCoverWrap}>
        {coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={coverUrl} alt="" className={styles.heroCoverImg} />
        ) : (
          // Kapak DB'de yok → Spotify'dan lazy proxy ile çek (ToS-uyumlu).
          <CoverArt
            kind="playlist"
            id={id}
            size={220}
            alt=""
            className={styles.heroCoverArtFill}
            fallback={<PlaylistCoverFallback platform={platform} iconSize={48} variant="hero" />}
          />
        )}
      </div>

      <div className={styles.heroBody}>
        <div className={styles.heroMetaRow}>
          <PlatformBadge platform={platform} />
          {trackCount != null && (
            <span className={styles.heroMetaText}>{trackCount} şarkı</span>
          )}
          {syncedAt && (
            <span className={styles.heroMetaText}>
              Son güncelleme: {formatSyncedAt(syncedAt)}
            </span>
          )}
        </div>

        <h1 className={styles.heroTitle}>{name}</h1>

        {description && (
          <p className={styles.heroDescription}>{description}</p>
        )}

        <div className={styles.heroActions}>
          {externalUrl && (
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(buttonStyles.base, buttonStyles.primary)}
            >
              Platformda aç
              <ExternalLink size={14} aria-hidden />
            </a>
          )}
          <SyncSummaryTrigger syncEnabled={syncEnabled} />
        </div>
      </div>
    </header>
  )
}
