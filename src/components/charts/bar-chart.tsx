'use client'

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import { useEffect, useState } from 'react'

interface HourlyBarChartProps {
  data: Array<{ hour: number; play_count: number }>
  accentColor?: string
}

interface TooltipPayloadEntry {
  value: number
}

interface CustomTooltipProps {
  active?: boolean
  payload?: TooltipPayloadEntry[]
  label?: number
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null
  const count = payload[0]?.value ?? 0
  const hourStr = String(label ?? 0).padStart(2, '0') + ':00'
  return (
    <div
      style={{
        background: 'var(--color-bg-elevated)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-sm)',
        padding: '6px 10px',
        fontFamily: 'var(--font-geist-mono, monospace)',
        fontSize: 'var(--text-xs)',
        color: 'var(--color-text-primary)',
        letterSpacing: '0.04em',
      }}
    >
      <div>{hourStr}</div>
      <div style={{ color: 'var(--color-text-tertiary)' }}>{count} dinleme</div>
    </div>
  )
}

export function HourlyBarChart({
  data,
  accentColor = '#F59E0B',
}: HourlyBarChartProps) {
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mq.matches)
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  const maxCount = Math.max(...data.map((d) => d.play_count), 1)

  const xAxisTicks = [0, 6, 12, 18]

  return (
    <ResponsiveContainer width="100%" height={120}>
      <BarChart data={data} barCategoryGap="10%" margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
        <XAxis
          dataKey="hour"
          ticks={xAxisTicks}
          tickFormatter={(v: number) => String(v).padStart(2, '0') + ':00'}
          tick={{
            fontFamily: 'var(--font-geist-mono, monospace)',
            fontSize: 10,
            fill: 'var(--color-text-tertiary)',
            letterSpacing: '0.06em',
          }}
          axisLine={false}
          tickLine={false}
          interval="preserveStartEnd"
        />
        <YAxis hide />
        <Tooltip
          content={<CustomTooltip />}
          cursor={{ fill: 'rgba(255,255,255,0.04)' }}
        />
        <Bar
          dataKey="play_count"
          radius={[2, 2, 0, 0]}
          isAnimationActive={!reducedMotion}
          animationDuration={600}
        >
          {data.map((entry) => (
            <Cell
              key={entry.hour}
              fill={
                entry.play_count === maxCount
                  ? accentColor
                  : 'var(--color-bg-elevated)'
              }
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
