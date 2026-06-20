'use client'

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { useState } from 'react'

interface DonutChartProps {
  data: Array<{ source: string; play_count: number; percentage: number }>
}

const PLATFORM_COLORS: Record<string, string> = {
  spotify: '#1DB954',
  'apple-music': '#FC3C44',
  apple_music: '#FC3C44',
  apple: '#FC3C44',
  'yt-music': '#FF0000',
  yt_music: '#FF0000',
  youtube: '#FF0000',
}

function getPlatformColor(source: string): string {
  const key = source.toLowerCase().replace(/\s+/g, '-')
  return PLATFORM_COLORS[key] ?? '#6B7280'
}

interface TooltipPayloadEntry {
  payload: { source: string; play_count: number; percentage: number }
}

interface CustomTooltipProps {
  active?: boolean
  payload?: TooltipPayloadEntry[]
}

function CustomTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null
  const item = payload[0]?.payload
  if (!item) return null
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
        boxShadow: '0 4px 16px rgba(0,0,0,0.18)',
      }}
    >
      <div style={{ fontWeight: 600 }}>{item.source}</div>
      <div style={{ color: 'var(--color-text-tertiary)', marginTop: 2 }}>
        {item.percentage}% · {item.play_count.toLocaleString('tr-TR')} dinleme
      </div>
    </div>
  )
}

export function DonutChart({ data }: DonutChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  const total = data.reduce((s, d) => s + d.play_count, 0)

  if (data.length === 0) {
    return (
      <div
        style={{
          height: 160,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'var(--font-geist-mono, monospace)',
          fontSize: 'var(--text-xs)',
          color: 'var(--color-text-tertiary)',
          letterSpacing: '0.06em',
        }}
      >
        Veri bekleniyor
      </div>
    )
  }

  const activeEntry = activeIndex !== null ? data[activeIndex] : null
  const centerValue = activeEntry
    ? `${activeEntry.percentage}%`
    : total.toLocaleString('tr-TR')
  const centerLabel = activeEntry
    ? activeEntry.source
    : 'dinleme'

  return (
    <ResponsiveContainer width={160} height={160}>
      <PieChart>
        <Pie
          data={data}
          dataKey="play_count"
          nameKey="source"
          cx="50%"
          cy="50%"
          innerRadius="52%"
          outerRadius="78%"
          strokeWidth={0}
          isAnimationActive={true}
          animationBegin={200}
          animationDuration={600}
          animationEasing="ease-out"
          onMouseEnter={(_, index) => setActiveIndex(index)}
          onMouseLeave={() => setActiveIndex(null)}
          style={{ cursor: 'pointer', outline: 'none' }}
          label={false}
          labelLine={false}
        >
          {data.map((entry, index) => (
            <Cell
              key={entry.source}
              fill={getPlatformColor(entry.source)}
              opacity={activeIndex === null || activeIndex === index ? 1 : 0.5}
            />
          ))}
          {/* Center label via SVG text inside PieChart */}
        </Pie>
        <Tooltip content={<CustomTooltip />} />
        {/* SVG center label — rendered as a custom label on the Pie */}
        <text
          x="50%"
          y="47%"
          textAnchor="middle"
          dominantBaseline="middle"
          fill="var(--color-text-primary)"
          fontSize={14}
          fontWeight={600}
          fontFamily="var(--font-geist, sans-serif)"
        >
          {centerValue}
        </text>
        <text
          x="50%"
          y="60%"
          textAnchor="middle"
          dominantBaseline="middle"
          fill="var(--color-text-tertiary)"
          fontSize={8}
          fontFamily="var(--font-geist-mono, monospace)"
          letterSpacing="0.06em"
        >
          {centerLabel.toUpperCase()}
        </text>
      </PieChart>
    </ResponsiveContainer>
  )
}
