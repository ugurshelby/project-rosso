'use client'

import { useState } from 'react'
import type { ChronotypeSummary } from '@/lib/analytics/identity'
import styles from './heatmap-chrono.module.css'

interface HeatmapChronoProps {
  data: ChronotypeSummary
}

function getCellColor(playCount: number, maxCount: number, isPeak: boolean): string {
  if (isPeak) return 'var(--color-accent)'
  if (maxCount === 0 || playCount === 0) return 'var(--color-bg-sunken)'
  const intensity = playCount / maxCount
  if (intensity >= 0.75) return 'color-mix(in srgb, var(--color-accent) 60%, var(--color-bg-sunken))'
  if (intensity >= 0.5)  return 'color-mix(in srgb, var(--color-accent) 35%, var(--color-bg-sunken))'
  if (intensity >= 0.25) return 'color-mix(in srgb, var(--color-accent) 18%, var(--color-bg-sunken))'
  return 'color-mix(in srgb, var(--color-accent) 8%, var(--color-bg-sunken))'
}

export function HeatmapChrono({ data }: HeatmapChronoProps) {
  const [hoveredHour, setHoveredHour] = useState<number | null>(null)

  const maxCount = data.available
    ? Math.max(...data.hourlyData.map((h) => h.play_count), 1)
    : 1

  const peakEntry = data.available
    ? data.hourlyData.find((h) => h.hour === data.peakHour)
    : null

  return (
    <section className={styles.section} aria-label="Kronotype analizi">
      <span className={styles.eyebrow}>Kronotype</span>
      <div className={styles.card}>
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <p className={styles.typeLabel}>
              {data.available ? data.label : '---'}
            </p>
            {data.available && (
              <span className={styles.peakBadge}>
                <span className={styles.peakDot} aria-hidden="true" />
                Zirve saat {data.peakHourLabel}
              </span>
            )}
          </div>
          {data.available && peakEntry && (
            <div className={styles.headerRight}>
              <span className={styles.statVal}>
                {peakEntry.play_count.toLocaleString('tr-TR')}
              </span>
              <span className={styles.statLabel}>o saatte dinleme</span>
            </div>
          )}
        </div>

        {data.available ? (
          <>
            <div
              className={styles.heatmapGrid}
              role="img"
              aria-label="Saatlik dinleme ısı haritası"
            >
              {data.hourlyData.map(({ hour, play_count }) => {
                const isPeak = hour === data.peakHour
                const cellColor = getCellColor(play_count, maxCount, isPeak)
                const isHovered = hoveredHour === hour
                return (
                  <div
                    key={hour}
                    className={styles.cell}
                    style={{ '--cell-color': cellColor } as React.CSSProperties}
                    onMouseEnter={() => setHoveredHour(hour)}
                    onMouseLeave={() => setHoveredHour(null)}
                    aria-label={`${String(hour).padStart(2, '0')}:00 — ${play_count.toLocaleString('tr-TR')} dinleme`}
                  >
                    {isHovered && (
                      <div className={styles.tooltip} role="tooltip">
                        <span className={styles.tooltipHour}>
                          {String(hour).padStart(2, '0')}:00
                        </span>
                        <span className={styles.tooltipCount}>
                          {play_count.toLocaleString('tr-TR')} dinleme
                        </span>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
            <div className={styles.hourLabels} aria-hidden="true">
              {['00:00', '06:00', '12:00', '18:00', '23:00'].map((h) => (
                <span key={h} className={styles.hourLabel}>{h}</span>
              ))}
            </div>
          </>
        ) : (
          <div className={styles.empty}>
            Dinleme geçmişini yüklediğinde dinleme saatlerin burada görünecek
          </div>
        )}
      </div>
    </section>
  )
}
