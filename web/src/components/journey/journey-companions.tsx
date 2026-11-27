'use client'

import { memo } from 'react'
import type { JourneyEslikcileri } from '@/lib/journey/eslikciler'
import { displayTrackTitle } from '@/lib/journey/display-title'
import { formatNumber } from '@/lib/i18n/format'
import { useT } from '@/lib/i18n/provider'
import { JourneyArtwork } from './journey-artwork'
import { JourneyMediaCard } from './journey-media-card'
import styles from './journey-companions.module.css'

interface JourneyCompanionsProps {
  lifetime: JourneyEslikcileri['lifetime']
  firstYear: number | null
  onBegin: () => void
}

/**
 * Prolog — "Yanında kimler vardı".
 * Yıllar boyu kalan sanatçılar 1:1 tam daire Ambient Color Bleed kartlarıyla,
 * geri dönülen şarkılar Tier-1 cam satırlarla sunulur — tümü saf ölçüm, yorum yok.
 */
export const JourneyCompanions = memo(function JourneyCompanions({
  lifetime,
  firstYear,
  onBegin,
}: JourneyCompanionsProps) {
  const { t, tp, locale } = useT()
  const sanatcilar = lifetime.artists.slice(0, 5)
  const sarkilar = lifetime.enduring.slice(0, 6)

  return (
    <section id="companions" data-journey-section className={styles.section} aria-labelledby="companions-title">
      <div className={styles.inner}>
        <header className={styles.head} data-j-reveal>
          <p className={styles.eyebrow}>{t('journey.companions.eyebrow')}</p>
          <h2 id="companions-title" className={styles.title}>
            {t('journey.companions.title')}
          </h2>
        </header>

        {sanatcilar.length > 0 ? (
          <div className={styles.block}>
            <p className={styles.label} data-j-reveal>
              {t('journey.companions.artistsLabel')}
            </p>
            <ol className={styles.artists} data-j-stagger>
              {sanatcilar.map((a, i) => (
                <li
                  key={a.name}
                  className={styles.artist}
                  data-lead={i === 0 ? 'true' : undefined}
                  data-j-stagger-item
                >
                  <JourneyMediaCard
                    kind="artist"
                    id={a.name}
                    imageUrl={a.imageUrl}
                    eyebrow={`#${String(i + 1).padStart(2, '0')}`}
                    title={a.name}
                    statPill={t('journey.companions.yearsSpan', {
                      from: a.firstYear,
                      to: a.lastYear,
                      count: a.yearsActive,
                    })}
                    tier={i === 0 ? 3 : 2}
                    featured={i === 0}
                    priority={i === 0}
                    size={i === 0 ? 360 : 220}
                  />
                </li>
              ))}
            </ol>
          </div>
        ) : null}

        {sarkilar.length > 0 ? (
          <div className={styles.block} data-j-reveal>
            <p className={styles.label}>{t('journey.companions.songsLabel')}</p>
            <ol className={styles.songs}>
              {sarkilar.map((s) => (
                <li key={s.trackId} className={styles.song}>
                  <div className={styles.songArt}>
                    <JourneyArtwork
                      id={s.trackId}
                      shape="square"
                      src={s.imageUrl}
                      size={96}
                      alt={`${s.artist} — ${s.title}`}
                    />
                  </div>
                  <div className={styles.songText}>
                    <span className={styles.songTitle} title={s.title}>
                      {displayTrackTitle(s.title)}
                    </span>
                    <span className={styles.songMeta}>
                      {s.artist} ·{' '}
                      {tp('journey.companions.inYears', s.years.length, {
                        count: formatNumber(s.years.length, locale),
                      })}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        ) : null}

        {firstYear ? (
          <button type="button" className={styles.begin} onClick={onBegin} data-j-reveal>
            <span>{t('journey.companions.begin', { year: firstYear })}</span>
            <span aria-hidden>↓</span>
          </button>
        ) : null}
      </div>
    </section>
  )
})
