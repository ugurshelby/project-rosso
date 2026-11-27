'use client'

import { memo, type CSSProperties } from 'react'
import type { JourneyYear, YearPalette } from '@/lib/journey/types'
import { formatNumber } from '@/lib/i18n/format'
import { useT } from '@/lib/i18n/provider'
import styles from './tectonic-split.module.css'

interface TectonicSplitProps {
  prevYear: JourneyYear
  breakpointYear: JourneyYear
  prevPalette: YearPalette
  breakPalette: YearPalette
}

/**
 * Dönüm Noktası (Optical Era Threshold) — iki farklı müzik dönemi arasındaki
 * sessiz mimari cam eşik. Karikatürize kırık/magma yerine, önceki yılın ışığını
 * yeni yılın ışığına bağlayan tek bir optik cam monoliti ve kromatik eksen çizgisi.
 */
export const TectonicSplit = memo(function TectonicSplit({
  prevYear,
  breakpointYear,
  prevPalette,
  breakPalette,
}: TectonicSplitProps) {
  const { t, locale } = useT()

  const prevPct = formatNumber(prevYear.discoveryRate, locale, {
    style: 'percent',
    maximumFractionDigits: 0,
  })
  const nextPct = formatNumber(breakpointYear.discoveryRate, locale, {
    style: 'percent',
    maximumFractionDigits: 0,
  })

  return (
    <section
      className={styles.thresholdSection}
      style={
        {
          '--shift-from': prevPalette.accent,
          '--shift-from-deep': prevPalette.primary,
          '--shift-to': breakPalette.accent,
          '--shift-to-glow': breakPalette.glow,
        } as CSSProperties
      }
      aria-label={t('journey.shift.ariaLabel', {
        from: prevYear.genreLabel,
        to: breakpointYear.genreLabel,
      })}
    >
      <div className={styles.ambientCrossfade} aria-hidden />

      <div className={styles.monolith} data-j-reveal>
        <div className={styles.topBar}>
          <span className={styles.eyebrowPill}>
            <span className={styles.eyebrowDot} aria-hidden />
            <span>{t('journey.shift.eyebrow')}</span>
            <span className={styles.eyebrowYears}>
              {prevYear.year} → {breakpointYear.year}
            </span>
          </span>
        </div>

        <div className={styles.eraGrid}>
          {/* Önceki Dönem (Sol — sakin ve çekilmiş) */}
          <div className={styles.eraBefore}>
            <span className={styles.eraTag}>{t('journey.shift.beforeLabel')}</span>
            <span className={styles.eraYearBefore}>{prevYear.year}</span>
            <h3 className={styles.eraGenreBefore}>{prevYear.genreLabel}</h3>
            <p className={styles.eraStats}>
              <span>{t('journey.shift.discovery', { pct: prevPct })}</span>
              <span className={styles.statSep} aria-hidden>·</span>
              <span>{t('journey.shift.plays', { count: formatNumber(prevYear.playCount, locale) })}</span>
            </p>
          </div>

          {/* Optik Eşik Ekseni (Merkez — saf geometrik prizma & kromatik geçiş çizgisi) */}
          <div className={styles.axisBridge} aria-hidden>
            <span className={styles.axisLineFrom} />
            <span className={styles.axisPrism}>
              <span className={styles.axisPrismCore} />
            </span>
            <span className={styles.axisLineTo} />
          </div>

          {/* Yeni Dönem (Sağ — odakta ve ışıklı) */}
          <div className={styles.eraAfter}>
            <span className={styles.eraTagAfter}>{t('journey.shift.afterLabel')}</span>
            <span className={styles.eraYearAfter}>{breakpointYear.year}</span>
            <h3 className={styles.eraGenreAfter}>{breakpointYear.genreLabel}</h3>
            <p className={styles.eraStatsAfter}>
              <span>{t('journey.shift.discovery', { pct: nextPct })}</span>
              <span className={styles.statSep} aria-hidden>·</span>
              <span>{t('journey.shift.plays', { count: formatNumber(breakpointYear.playCount, locale) })}</span>
            </p>
          </div>
        </div>

        {/* Alt kenar kromatik ışık yakalama şeridi */}
        <div className={styles.horizonLine} aria-hidden />
      </div>
    </section>
  )
})
