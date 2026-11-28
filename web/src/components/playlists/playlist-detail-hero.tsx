'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { motion } from 'motion/react'
import { ArrowLeft, ExternalLink, Pencil, Play, TrendingUp } from 'lucide-react'
import type { CSSProperties } from 'react'
import { PlaylistCoverFallback } from './playlist-cover-fallback'
import { CoverArt } from '@/components/media/cover-art'
import { sizedUrl } from '@/lib/images/sized-url'

const PlaylistEditModal = dynamic(
  () => import('./playlist-edit-modal').then((m) => m.PlaylistEditModal),
  { ssr: false },
)
import { getPlaylistExternalUrl, platformConfig } from '@/lib/platforms'
import { useCoverPalette } from '@/hooks/use-cover-palette'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { springFor, SPRING_REVEAL } from '@/lib/motion/apple-spring'
import { useT } from '@/lib/i18n/provider'
import type { Translator } from '@/lib/i18n/translate'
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
  /** Büyüme grafiği görünürse hero aksiyon şeridinde analitik kesite atlama pili açılır. */
  hasGrowth?: boolean
}

const NF = new Intl.NumberFormat('en-US')

function formatSyncedAt(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function formatTotalDuration(ms: number, t: Translator['t']): string {
  const totalMinutes = Math.round(ms / 60000)
  if (totalMinutes < 60) return t('playlists.detailHero.durationMin', { count: totalMinutes })
  const h = Math.floor(totalMinutes / 60)
  const m = totalMinutes % 60
  return m === 0
    ? t('playlists.detailHero.durationHr', { count: h })
    : t('playlists.detailHero.durationHrMin', { hours: h, minutes: m })
}

function buildMetaParts(
  trackCount: number | null,
  totalDurationMs: number | null,
  platform: Platform,
  syncedAt: string | null,
  t: Translator['t'],
): string[] {
  const platformLabel = platformConfig[platform]?.label ?? platform
  const parts: string[] = []
  if (trackCount != null) parts.push(t('playlists.detailHero.songsCount', { count: NF.format(trackCount) }))
  if (totalDurationMs) parts.push(formatTotalDuration(totalDurationMs, t))
  parts.push(platformLabel)
  if (syncedAt) parts.push(t('playlists.detailHero.lastUpdated', { date: formatSyncedAt(syncedAt) }))
  return parts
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
  hasGrowth = false,
}: PlaylistDetailHeroProps) {
  const { t } = useT()
  const externalUrl = getPlaylistExternalUrl(platform, platformId)
  const platformLabel = platformConfig[platform]?.label ?? platform
  const metaParts = buildMetaParts(trackCount, totalDurationMs, platform, syncedAt, t)
  const trimmedDescription = description?.trim() || null
  const [editOpen, setEditOpen] = useState(false)
  const reduced = usePrefersReducedMotion()

  const palette = useCoverPalette(coverUrl)
  const heroStyle = {
    ...(palette.dominant ? { '--hero-color': palette.dominant } : {}),
    ...(palette.muted ? { '--hero-color-muted': palette.muted } : {}),
  } as CSSProperties

  return (
    <header className={styles.hero} style={heroStyle}>
      {/* Heroic Glassmorphism — 1:1 kırpılmamış kapaktan beslenen ambient color bleed */}
      <div className={styles.heroCanvas} aria-hidden="true">
        {coverUrl && (
          <>
            <div className={styles.heroOrbPrimary}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={sizedUrl(coverUrl, 64)}
                alt=""
                className={styles.heroAmbientImg}
                loading="lazy"
                fetchPriority="low"
                decoding="async"
              />
            </div>
            <div className={styles.heroOrbSecondary}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={sizedUrl(coverUrl, 64)}
                alt=""
                className={styles.heroAmbientImg}
                loading="lazy"
                fetchPriority="low"
                decoding="async"
              />
            </div>
          </>
        )}
        <div className={styles.heroPaletteWash} />
        <div className={styles.heroScrim} />
      </div>

      <div className={styles.heroTopBar}>
        <Link href="/playlists" className={styles.heroBackLink}>
          <ArrowLeft size={14} strokeWidth={1.85} aria-hidden />
          <span>{t('playlists.detailHero.backToPlaylists')}</span>
        </Link>
      </div>

      <div className={styles.heroStage}>
        <motion.div
          className={styles.heroCoverMotion}
          initial={reduced ? false : { opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={springFor(reduced, SPRING_REVEAL)}
        >
          <button
            type="button"
            className={styles.heroCoverButton}
            onClick={() => setEditOpen(true)}
            aria-label={t('playlists.detailHero.editPlaylist')}
          >
            {coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={sizedUrl(coverUrl, 240)}
                alt=""
                className={styles.heroCoverImg}
                loading="eager"
                fetchPriority="high"
                decoding="async"
              />
            ) : (
              <CoverArt
                kind="playlist"
                id={id}
                size={240}
                priority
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
            <span className={styles.heroCoverEdit} aria-hidden="true">
              <Pencil size={26} strokeWidth={1.6} />
              <span>{t('playlists.detailHero.choosePhoto')}</span>
            </span>
          </button>
        </motion.div>

        <div className={styles.heroInfo}>
          <span className={styles.heroEyebrow}>{t('playlists.detailHero.eyebrow')}</span>
          <h1 className={styles.heroTitle} title={name}>{name}</h1>
          {trimmedDescription && (
            <p className={styles.heroDescription}>{trimmedDescription}</p>
          )}
          <div className={styles.heroMetaRow}>
            {metaParts.map((part, idx) => (
              <span key={idx} className={styles.heroMetaPill}>
                {part}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Rosso Aksiyon Şeridi — Seviye 3 birincil CTA + Seviye 2 anlamlı ikincil aksiyonlar */}
      <div className={styles.heroActionStrip}>
        <div className={styles.heroActionsLeft}>
          {externalUrl ? (
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.heroActionPrimary}
              aria-label={t('playlists.detailHero.playOnPlatform', { platform: platformLabel })}
            >
              <Play size={15} fill="currentColor" strokeWidth={0} aria-hidden />
              <span>{t('playlists.detailHero.openInSpotify')}</span>
              <ExternalLink size={13} strokeWidth={1.85} className={styles.heroExternalIcon} aria-hidden />
            </a>
          ) : null}

          <button
            type="button"
            className={externalUrl ? styles.heroActionSecondary : styles.heroActionPrimary}
            onClick={() => setEditOpen(true)}
          >
            <Pencil size={15} strokeWidth={1.75} aria-hidden />
            <span>{t('playlists.detailHero.editPlaylist')}</span>
          </button>

          {hasGrowth && (
            <a href="#playlist-growth" className={styles.heroActionSecondary}>
              <TrendingUp size={15} strokeWidth={1.75} aria-hidden />
              <span>{t('playlists.detailHero.jumpToGrowth')}</span>
            </a>
          )}
        </div>
      </div>

      {editOpen && (
        <PlaylistEditModal
          open={editOpen}
          onClose={() => setEditOpen(false)}
          playlistId={id}
          initialName={name}
          initialDescription={description}
          coverUrl={coverUrl}
        />
      )}
    </header>
  )
}
