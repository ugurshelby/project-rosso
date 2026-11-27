import { Suspense } from 'react'
import Link from 'next/link'
import { requireAuth } from '@/lib/auth'
import { getT } from '@/lib/i18n/server'
import type { MessageKey } from '@/lib/i18n'
import { gosterimKaynagi } from '@/lib/demo/read'
import { LockedShell } from '@/components/phase/locked-shell'
import { triggerUserRefresh } from '@/lib/sync/trigger-refresh'
import { getTastePackage, getListeningYearRange } from '@/lib/analytics/identity'
import type {
  ChronotypeSummary,
  GenreDistribution,
  ListeningYearRange,
} from '@/lib/analytics/identity'
import { IdentityHero } from '@/components/taste/identity-hero'
import type { MusicalIdentity } from '@/components/taste/identity-hero'
import { IdentityBadges } from '@/components/taste/identity-badges'
import { HeatmapChrono } from '@/components/taste/heatmap-chrono'
import { GenreDNA } from '@/components/taste/genre-dna'
import { VibeCardHero } from '@/components/taste/vibe-card-hero'
import { VibeCardArt } from '@/components/vibe-cards/vibe-card-art'
import { matchVibeCard } from '@/lib/vibe-cards/match'
import { TwoStrips } from '@/components/taste/two-strips'
import { L1TastePreview } from '@/components/taste/l1-taste-preview'
import { L3LevelUpToast } from '@/components/taste/l3-level-up-toast'
import { getTasteProfile, getTopStrips } from '@/lib/analytics/taste-profile'
import { getLongTermTopTracks } from '@/lib/spotify/long-term-top'
import { LoyalArtistsSection } from './loyal-artists-section'
import { TasteExtras } from './taste-extras'
import styles from './taste.module.css'

const GENRE_KEY_MAP: Record<string, string> = {
  'Jazz': 'jazz',
  'Electronic': 'electronic',
  'Metal': 'metal',
  'Folk': 'folk',
  'Alternative': 'alternative',
  'Classical': 'classical',
  'Pop': 'pop',
  'Hip-Hop': 'hipHop',
  'R&B': 'rnb',
  'Latin': 'latin',
  'Blues': 'blues',
  'Rock': 'rock',
  'Indie': 'indie',
  'Soul': 'soul',
  'Arabesque': 'arabesque',
  'Country': 'country',
}

function getChronoKey(peakHour: number): string {
  if (peakHour >= 22 || peakHour <= 5) return 'night'
  if (peakHour >= 6 && peakHour <= 11) return 'morning'
  if (peakHour >= 12 && peakHour <= 16) return 'noon'
  return 'evening'
}

function deriveMusicalIdentity(
  chronotype: ChronotypeSummary,
  genre: GenreDistribution,
  yearRange: ListeningYearRange,
  t: Awaited<ReturnType<typeof getT>>['t'],
): MusicalIdentity | null {
  if (!chronotype.available && !genre.available) return null

  const topGenre = genre.available && genre.genres.length > 0 ? genre.genres[0]!.genre : null
  const chronoKey = chronotype.available ? getChronoKey(chronotype.peakHour) : 'evening'

  const genreKey = topGenre
    ? (Object.keys(GENRE_KEY_MAP).find(
        (k) => topGenre.toLowerCase().includes(k.toLowerCase()) || k.toLowerCase().includes(topGenre.toLowerCase()),
      ) ?? null)
    : null
  const catalogGenreKey = genreKey ? GENRE_KEY_MAP[genreKey] : null

  const name = catalogGenreKey
    ? t(`taste.identity.names.${catalogGenreKey}.${chronoKey}` as MessageKey)
    : t(`taste.identity.chronoFallback.${chronoKey}` as MessageKey)

  const subtitleParts: string[] = []
  if (topGenre) subtitleParts.push(topGenre)
  if (chronotype.available) subtitleParts.push(t('taste.identity.peak', { label: chronotype.peakHourLabel }))
  if (
    yearRange.available &&
    yearRange.firstYear !== null &&
    yearRange.lastYear !== null &&
    yearRange.firstYear !== yearRange.lastYear
  ) {
    subtitleParts.push(`${yearRange.firstYear}–${yearRange.lastYear}`)
  }

  const description = t(`taste.identity.descriptions.${chronoKey}` as MessageKey)

  return { name, subtitle: subtitleParts.join(' · '), description }
}

export default async function TastePage() {
  const user = await requireAuth()
  const [{ t }, { veriKullanicisi, demoMu, kilitAcik }] = await Promise.all([
    getT(),
    gosterimKaynagi(user.id, 'taste'),
  ])

  if (kilitAcik) {
    void triggerUserRefresh(user.id, 'recently_played')
  }

  const [tastePkg, yearRange, tasteProfile, topStrips] = await Promise.all([
    getTastePackage(veriKullanicisi),
    getListeningYearRange(veriKullanicisi),
    getTasteProfile(veriKullanicisi),
    getTopStrips(veriKullanicisi, 10),
  ])

  if (!tastePkg) {
    if (kilitAcik) {
      const longTermTop = !tasteProfile.hasL2
        ? await getLongTermTopTracks(user.id)
        : { ok: false as const, reason: 'failed' as const }

      return (
        <div className={styles.emptyState}>
          <h1 className={styles.emptyTitle}>{t('taste.empty.title')}</h1>
          <p className={styles.emptyBody}>{t('taste.empty.body')}</p>
          {longTermTop.ok && longTermTop.tracks.length > 0 && (
            <L1TastePreview tracks={longTermTop.tracks} t={t} />
          )}
          <Link href="/dashboard" className={styles.emptyLink}>{t('taste.empty.backHome')}</Link>
        </div>
      )
    }

    return (
      <LockedShell
        featureKey="taste"
        isLocked={true}
        actionAdim="zip"
        missingZips={['streaming']}
        title={t('taste.empty.title')}
        description={t('taste.empty.body')}
      >
        <div className={styles.emptyState}>
          <h1 className={styles.emptyTitle}>{t('taste.empty.title')}</h1>
          <p className={styles.emptyBody}>{t('taste.empty.body')}</p>
        </div>
      </LockedShell>
    )
  }

  const { genre, chronotype } = tastePkg
  const identity = deriveMusicalIdentity(chronotype, genre, yearRange, t)
  const vibeCardId = matchVibeCard(tasteProfile, veriKullanicisi)

  const mainContent = (
    <div className={styles.pageFlow}>
      {/* 1. Musical Identity — 1:1 görsel odaklı, progressive blur hero kartı */}
      <div className={styles.identityPlate}>
        <VibeCardArt
          id={vibeCardId}
          className={styles.plateArt}
          priority
          sizes="(min-width: 768px) 50vw, 100vw"
        />
        <div className={styles.plateBlurLayer} aria-hidden="true" />
        <VibeCardHero seed={veriKullanicisi} vibeCardId={vibeCardId} t={t} />
        <IdentityHero identity={identity} dominantGenreColor="var(--accent)" t={t} />
      </div>

      {/* 2. Top 5 Overview · Discovery Score · Ongoing Now — eşit önemde 3'lü ızgara */}
      <Suspense fallback={<div className={styles.bentoSkeleton} />}>
        <TasteExtras userId={veriKullanicisi} />
      </Suspense>

      {/* 3. Right Now & Constants */}
      <TwoStrips strips={topStrips} t={t} />

      {/* 4. Genre DNA — statik, özgür ve orantılı görselleştirme */}
      <GenreDNA
        data={genre}
        coveragePct={tasteProfile.genreCoveragePct}
        isMature={tasteProfile.isMature}
      />

      {/* 5. Chronotype */}
      <HeatmapChrono data={chronotype} />

      {/* 6. Artists of the Year */}
      <Suspense fallback={null}>
        <LoyalArtistsSection userId={veriKullanicisi} />
      </Suspense>

      {/* 7. Musical Identity System — 3 Core Axes (en altta, minimal ve net) */}
      {tasteProfile.available && (
        <IdentityBadges
          words={tasteProfile.identityWords}
          blurb={tasteProfile.identityBlurb}
          coveragePct={tasteProfile.genreCoveragePct}
          isMature={tasteProfile.isMature}
        />
      )}
    </div>
  )

  if (!kilitAcik) {
    return (
      <LockedShell
        featureKey="taste"
        isLocked={true}
        demo={demoMu}
        actionAdim="zip"
        missingZips={['streaming']}
        title={t('taste.empty.title')}
        description={t('taste.empty.body')}
      >
        {mainContent}
      </LockedShell>
    )
  }

  return (
    <>
      <L3LevelUpToast hasL3={tasteProfile.hasL3} />
      {mainContent}
    </>
  )
}
