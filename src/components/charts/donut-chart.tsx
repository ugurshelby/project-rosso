'use client'

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'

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
      }}
    >
      <div>{item.source}</div>
      <div style={{ color: 'var(--color-text-tertiary)' }}>
        {item.percentage}% · {item.play_count} dinleme
      </div>
    </div>
  )
}

export function DonutChart({ data }: DonutChartProps) {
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

  return (
    <ResponsiveContainer width={160} height={160}>
      <PieChart>
        <Pie
          data={data}
          dataKey="play_count"
          nameKey="source"
          innerRadius="55%"
          outerRadius="80%"
          strokeWidth={0}
          isAnimationActive={false}
        >
          {data.map((entry) => (
            <Cell key={entry.source} fill={getPlatformColor(entry.source)} />
          ))}
        </Pie>
        <Tooltip content={<CustomTooltip />} />
      </PieChart>
    </ResponsiveContainer>
  )
}
