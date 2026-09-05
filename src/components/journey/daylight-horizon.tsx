'use client'

import { useMemo } from 'react'
import type { CircadianDrift, IntentionalityQuotient, RejectionSignature, YearPalette } from '@/lib/journey/types'
import styles from './daylight-horizon.module.css'

interface DaylightHorizonProps {
  year: number
  circadian: CircadianDrift
  intentionality: IntentionalityQuotient
  rejection: RejectionSignature
  palette: YearPalette
}

function formatCentroidTime(hourFloat: number): string {
  const totalMin = Math.round(hourFloat * 60)
  const h = Math.floor(totalMin / 60) % 24
  const m = totalMin % 60
  const pad = (n: number) => n.toString().padStart(2, '0')
  return `${pad(h)}:${pad(m)}`
}

export function DaylightHorizon({
  year,
  circadian,
  intentionality,
  rejection,
  palette,
}: DaylightHorizonProps) {
  // Centroid angle: 00:00 = 0deg, 06:00 = 90deg, 12:00 = 180deg, 18:00 = 270deg
  const centroidAngleDeg = useMemo(() => {
    const angle = (circadian.centroidHour / 24) * 360
    return Math.round(angle * 10) / 10
  }, [circadian.centroidHour])

  // Hourly distribution tick lines in standard 300x300 viewBox
  const tickLines = useMemo(() => {
    const distribution = circadian.hourlyDistribution || []
    const maxPlays = Math.max(...distribution, 1)

    return distribution.map((plays, h) => {
      const angleDeg = (h / 24) * 360
      const rad = ((angleDeg - 90) * Math.PI) / 180

      // Bar length between 6px and 22px
      const length = 6 + (plays / maxPlays) * 20
      const rInner = 104
      const rOuter = rInner + length

      const cx = 150
      const cy = 150

      const x1 = cx + rInner * Math.cos(rad)
      const y1 = cy + rInner * Math.sin(rad)
      const x2 = cx + rOuter * Math.cos(rad)
      const y2 = cy + rOuter * Math.sin(rad)

      // Night hours vs daylight hours
      const isNight = [22, 23, 0, 1, 2, 3, 4].includes(h)
      const stroke = isNight ? '#c084fc' : '#f59e0b'
      const opacity = Math.max(0.25, Math.min(0.95, 0.25 + (plays / maxPlays) * 0.7))

      return {
        key: h,
        x1,
        y1,
        x2,
        y2,
        stroke,
        opacity,
      }
    })
  }, [circadian.hourlyDistribution])

  const formattedTime = formatCentroidTime(circadian.centroidHour)
  const isNightDominant = circadian.centroidHour < 6 || circadian.centroidHour >= 22

  const nightSharePct = Math.round((circadian.nightShare ?? 0.35) * 100)
  const agencyPct = Math.round((intentionality.agencyScore ?? 0.6) * 100)
  const skipRatePct = Math.round((rejection.immediateRejectionRate ?? 0.05) * 100)

  return (
    <div
      className={styles.gaugeContainer}
      style={
        {
          '--y-glow': palette.glow,
          '--y-accent': palette.accent,
          '--y-deep': palette.deep,
        } as React.CSSProperties
      }
      aria-label={`The Daylight Horizon 24-hour routine cycle for ${year}`}
    >
      <div className={styles.gaugeWheel}>
        {/* Continuous 360° radiant horizon ring */}
        <div className={styles.conicRing} aria-hidden />

        {/* 24-hour radial distribution tick bars */}
        <svg className={styles.ticksSvg} viewBox="0 0 300 300" aria-hidden>
          {tickLines.map((t) => (
            <line
              key={t.key}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={t.stroke}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeOpacity={t.opacity}
            />
          ))}
        </svg>

        {/* Compass Cardinal Points */}
        <span className={`${styles.compassLabel} ${styles.label00}`}>00:00</span>
        <span className={`${styles.compassLabel} ${styles.label06}`}>06:00</span>
        <span className={`${styles.compassLabel} ${styles.label12}`}>12:00</span>
        <span className={`${styles.compassLabel} ${styles.label18}`}>18:00</span>

        {/* Dynamic Centroid Needle Indicator */}
        <div
          className={styles.needleArm}
          style={{
            transform: `translate3d(-50%, -100%, 0) rotate(${centroidAngleDeg}deg)`,
          }}
          aria-hidden
        >
          <div className={styles.needleBeam} />
          <div className={styles.needleTip} />
        </div>

        {/* Central Hub */}
        <div className={styles.hub}>
          <span className={styles.hubEyebrow}>Centroid Hour</span>
          <span className={styles.hubTime}>{formattedTime}</span>
          <span className={styles.hubTag}>
            {isNightDominant ? '🌙 Nocturnal Pulse' : '☀️ Solar Apex'}
          </span>
          <span className={styles.hubTz}>Europe / Istanbul</span>
        </div>
      </div>

      {/* 3-Column Mobile-First Telemetry Strip */}
      <div className={styles.gaugeFooter}>
        <div className={styles.footerMetric}>
          <span className={styles.metricTitle}>Night Ratio</span>
          <span className={styles.metricValue}>{nightSharePct}%</span>
          <span className={styles.metricSub}>{100 - nightSharePct}% daylight</span>
        </div>

        <div className={styles.footerMetric}>
          <span className={styles.metricTitle}>Agency Score</span>
          <span className={styles.metricValue}>{agencyPct}%</span>
          <span className={styles.metricSub}>Active Choice</span>
        </div>

        <div className={styles.footerMetric}>
          <span className={styles.metricTitle}>Skip Velocity</span>
          <span className={styles.metricValue}>{skipRatePct}%</span>
          <span className={styles.metricSub}>&lt;5s Rejection</span>
        </div>
      </div>
    </div>
  )
}
