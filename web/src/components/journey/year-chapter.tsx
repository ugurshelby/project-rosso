'use client'

import { memo, useMemo, type CSSProperties } from 'react'
import type { JourneyCover, JourneyYear, YearPalette } from '@/lib/journey/types'
import type { YilSahnesi } from '@/lib/journey/yil-sahnesi'
import { ayAdi, donemEtiketi, donemler, type EslikciYil } from '@/lib/journey/eslikciler'
import { displayTrackTitle } from '@/lib/journey/display-title'
import { formatNumber } from '@/lib/i18n/format'
import { useT } from '@/lib/i18n/provider'
import { JourneyArtwork } from './journey-artwork'
import { JourneyMediaCard } from './journey-media-card'
import styles from './year-chapter.module.css'

export interface YearChapterProps {
  index: number
  year: JourneyYear
  eslikci: EslikciYil
  /** Zengin arşiv: yılın 2.–10. parçaları için kapak vitrini (JourneyCover[]). */
  covers?: JourneyCover[]
  sahne: YilSahnesi
  palette: YearPalette
  isBreak?: boolean
  isFirst?: boolean
}

const METRIK: Record<string, 'plays' | 'discovery' | 'genres' | 'repeats'> = {
  plays: 'plays',
  discovery: 'discovery',
  genres: 'genres',
  'repeats per song': 'repeats',
}

/**
 * Yıl bölümü — Müze Sergisi Scrollytelling.
 *
 * Masaüstünde sol sütun (`stickyRail`) sabit kalırken sağ sütunda (`exhibitStream`)
 * 1:1 kırpılmamış Ambient Color Bleed özet kartları (şarkı/sanatçı/albüm),
 * 2.–8. parça arşivi (`orbitShelf`), ay akışı (`seasons`) ve en yoğun ay olgusu akar.
 */
export const YearChapter = memo(function YearChapter({
  index,
  year,
  eslikci,
  covers = [],
  sahne,
  palette,
  isBreak = false,
  isFirst = false,
}: YearChapterProps) {
  const { t, tp, locale } = useT()
  const donem = useMemo(() => donemler(eslikci.months), [eslikci.months])

  const sarki = eslikci.topTracks[0] ?? null
  const sanatci = eslikci.topArtists[0] ?? null
  const album = eslikci.topAlbums[0] ?? null
  const yogun = eslikci.yogunAy

  // 1. şarkı dışındaki en çok dinlenen 7 parça (#02..#08)
  const orbitTracks = useMemo(() => {
    const heroId = sarki?.trackId
    const heroTitle = sarki?.title?.toLowerCase()
    const filtered = covers.filter((c) => {
      if (heroId && c.trackId === heroId) return false
      if (!heroId && heroTitle && c.title.toLowerCase() === heroTitle) return false
      return true
    })
    return filtered.slice(0, 7)
  }, [covers, sarki])

  const metrikAnahtari = METRIK[sahne.mansetEtiket] ?? 'plays'
  const mansetDeger =
    metrikAnahtari === 'discovery'
      ? formatNumber(year.discoveryRate, locale, { style: 'percent', maximumFractionDigits: 0 })
      : metrikAnahtari === 'plays'
        ? formatNumber(year.playCount, locale)
        : sahne.mansetDeger

  const saat = Math.round(eslikci.minutes / 60)
  // Sahnenin kahramanı: keşif yılı sanatçıyla, sakin yıl albümle, dağılma eşit, diğerleri şarkıyla açılır.
  const kahraman =
    sahne.tur === 'kesif'
      ? 'artist'
      : sahne.tur === 'sakin'
        ? 'album'
        : sahne.tur === 'dagilma'
          ? null
          : 'song'

  return (
    <section
      id={`year-${year.year}`}
      data-journey-section
      data-tur={sahne.tur}
      className={styles.chapter}
      aria-labelledby={`year-${year.year}-title`}
      style={
        {
          '--y-accent': palette.accent,
          '--y-from': palette.primary,
          '--y-to': palette.deep,
          '--y-glow': palette.glow,
        } as CSSProperties
      }
    >
      <div className={styles.exhibition}>
        {/* Sol Sütun (Masaüstü Sticky Künye) */}
        <header className={styles.stickyRail} data-j-reveal>
          <p className={styles.eyebrow}>{t('journey.chapter.eyebrow', { index, year: year.year })}</p>

          <div className={styles.titleRow}>
            <h2 id={`year-${year.year}-title`} className={styles.year}>
              {year.year}
            </h2>
            {isBreak ? (
              <span className={styles.breakBadge} title={t('journey.view.breakYearTitle')}>
                {t('journey.view.breakYearBadge')}
              </span>
            ) : null}
          </div>

          <div className={styles.mansetPlaque}>
            <span className={styles.mansetDeger}>{mansetDeger}</span>
            <div className={styles.mansetMetaRow}>
              <span className={styles.mansetEtiket}>{t(`journey.chapter.metric.${metrikAnahtari}`)}</span>
              <span className={styles.mansetYan}>
                {tp('journey.chapter.hours', saat, { count: formatNumber(saat, locale) })}
              </span>
            </div>
          </div>

          <div className={styles.railRule} aria-hidden />
        </header>

        {/* Sağ Sütun (Sergi Akışı: Ana Üçlü + Zengin Arşiv + Ay Akışı + En Yoğun Ay) */}
        <div className={styles.exhibitStream}>
          <div className={`${styles.trio} ${kahraman === null ? styles.trioBalanced : ''}`} data-j-stagger>
            {sarki ? (
              <div
                className={`${styles.trioSlot} ${kahraman === 'song' ? styles.trioHeroSlot : ''}`}
                data-j-stagger-item
              >
                <JourneyMediaCard
                  kind="track"
                  id={sarki.trackId || `sarki-${year.year}`}
                  imageUrl={sarki.imageUrl}
                  eyebrow={t('journey.chapter.songOfYear')}
                  title={displayTrackTitle(sarki.title)}
                  subtitle={sarki.artist}
                  statPill={tp('journey.chapter.plays', sarki.plays, { count: formatNumber(sarki.plays, locale) })}
                  tier={kahraman === 'song' ? 3 : 2}
                  featured={kahraman === 'song'}
                  priority={isFirst}
                  size={480}
                />
              </div>
            ) : null}

            {sanatci ? (
              <div
                className={`${styles.trioSlot} ${kahraman === 'artist' ? styles.trioHeroSlot : ''}`}
                data-j-stagger-item
              >
                <JourneyMediaCard
                  kind="artist"
                  id={sanatci.name}
                  imageUrl={sanatci.imageUrl}
                  eyebrow={t('journey.chapter.artistOfYear')}
                  title={sanatci.name}
                  statPill={tp('journey.chapter.plays', sanatci.plays, { count: formatNumber(sanatci.plays, locale) })}
                  tier={kahraman === 'artist' ? 3 : 2}
                  featured={kahraman === 'artist'}
                  size={360}
                />
              </div>
            ) : null}

            {album ? (
              <div
                className={`${styles.trioSlot} ${kahraman === 'album' ? styles.trioHeroSlot : ''}`}
                data-j-stagger-item
              >
                <JourneyMediaCard
                  kind="album"
                  id={`album-${year.year}-${album.album}`}
                  imageUrl={album.imageUrl}
                  eyebrow={t('journey.chapter.albumOfYear')}
                  title={album.album}
                  subtitle={album.artist}
                  tier={kahraman === 'album' ? 3 : 2}
                  featured={kahraman === 'album'}
                  size={360}
                />
              </div>
            ) : null}
          </div>

          {/* Zengin Arşiv: Yılın 2.–8. parçaları (Tier-1 Ambient Glass Rafı) */}
          {orbitTracks.length > 0 ? (
            <div className={styles.orbitShelf} data-j-reveal>
              <p className={styles.sectionLabel}>{t('journey.chapter.orbitLabel')}</p>
              <ol className={styles.orbitGrid} data-j-stagger>
                {orbitTracks.map((track, idx) => (
                  <li key={`${year.year}-${track.trackId}-${idx}`} className={styles.orbitTile} data-j-stagger-item>
                    <div className={styles.orbitArtWrap}>
                      <JourneyArtwork
                        id={track.trackId}
                        shape="square"
                        src={track.imageUrl}
                        size={160}
                        alt={`${track.artist} — ${track.title}`}
                        fallbackTitle={track.title}
                        fallbackSubtitle={track.artist}
                      />
                      <span className={styles.orbitRank}>#{String(idx + 2).padStart(2, '0')}</span>
                    </div>
                    <span className={styles.orbitTitle} title={track.title}>
                      {displayTrackTitle(track.title)}
                    </span>
                    <span className={styles.orbitArtist} title={track.artist}>
                      {track.artist}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}

          {/* Yılın akışı: dönemler (Tier-1 Ambient Glass) */}
          {donem.length > 0 ? (
            <div className={styles.seasons} data-j-reveal>
              <p className={styles.sectionLabel}>{t('journey.chapter.seasonsLabel')}</p>
              <ol className={styles.seasonList}>
                {donem.map((d) => (
                  <li key={`${d.from}-${d.artist}`} className={styles.season}>
                    <div className={styles.seasonArt}>
                      <JourneyArtwork
                        id={d.track.trackId || `donem-${year.year}-${d.from}`}
                        shape="square"
                        src={d.track.imageUrl}
                        size={96}
                        alt={`${d.track.artist} — ${d.track.title}`}
                      />
                    </div>
                    <div className={styles.seasonText}>
                      <span className={styles.seasonWhen}>{donemEtiketi(d, locale)}</span>
                      <span className={styles.seasonArtist} title={d.artist}>
                        {d.artist}
                      </span>
                      <span className={styles.seasonSong} title={d.track.title}>
                        {displayTrackTitle(d.track.title)}
                      </span>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}

          {yogun ? (
            <p className={styles.densest} data-j-reveal>
              <span className={styles.densestDot} aria-hidden />
              <span>
                {t('journey.chapter.densestMonth', {
                  month: ayAdi(yogun.month, locale, 'long'),
                  title: displayTrackTitle(yogun.title),
                  plays: formatNumber(yogun.plays, locale),
                })}
              </span>
            </p>
          ) : null}
        </div>
      </div>
    </section>
  )
})
