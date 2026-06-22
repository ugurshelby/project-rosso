'use client'

import { useState, useTransition } from 'react'

interface AutoPlaylistRule {
  id?: string
  rule_type: string
  track_count: 20 | 50 | 100
  target_platforms: string[]
  enabled: boolean
  last_run_at?: string | null
}

interface Props {
  initialRule: AutoPlaylistRule | null
}

const TRACK_COUNT_OPTIONS: Array<20 | 50 | 100> = [20, 50, 100]
const PLATFORM_OPTIONS = [
  { value: 'spotify', label: 'Spotify', color: '#1DB954' },
  { value: 'apple_music', label: 'Apple Music', color: '#FC3C44' },
  { value: 'yt_music', label: 'YouTube Music', color: '#FF0000' },
] as const

export function MonthlyPlaylistRule({ initialRule }: Props) {
  const [rule, setRule] = useState<AutoPlaylistRule>(
    initialRule ?? {
      rule_type: 'top_month',
      track_count: 50,
      target_platforms: [],
      enabled: false,
    },
  )
  const [isSaving, startSaving] = useTransition()
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null)

  async function save(patch: Partial<AutoPlaylistRule>) {
    const next = { ...rule, ...patch }
    setRule(next)

    if (next.target_platforms.length === 0) return

    startSaving(async () => {
      const res = await fetch('/api/automations/playlist-rule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rule_type: next.rule_type,
          track_count: next.track_count,
          target_platforms: next.target_platforms,
          enabled: next.enabled,
        }),
      })
      if (res.ok) {
        setFeedback({ ok: true, msg: 'Kaydedildi' })
        setTimeout(() => setFeedback(null), 2000)
      } else {
        setFeedback({ ok: false, msg: 'Kaydedilemedi, tekrar dene' })
      }
    })
  }

  function togglePlatform(platform: string) {
    const platforms = rule.target_platforms.includes(platform)
      ? rule.target_platforms.filter((p) => p !== platform)
      : [...rule.target_platforms, platform]
    save({ target_platforms: platforms })
  }

  return (
    <div className="card space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-[var(--color-text-primary)] text-base">
            Aylık Top Playlist
          </h3>
          <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">
            Her ayın 1&apos;i çalışır, bir önceki ayın en çok dinlenen şarkılarını listeler
          </p>
        </div>

        {/* on-off-button.css pattern */}
        <label className="relative inline-flex items-center cursor-pointer">
          <input
            type="checkbox"
            className="sr-only peer"
            checked={rule.enabled}
            onChange={(e) => save({ enabled: e.target.checked })}
            disabled={isSaving}
          />
          <div className="w-11 h-6 bg-[var(--color-border)] rounded-full peer
            peer-checked:bg-[var(--color-accent)]
            after:content-[''] after:absolute after:top-0.5 after:left-0.5
            after:bg-white after:rounded-full after:h-5 after:w-5
            after:transition-all peer-checked:after:translate-x-5" />
        </label>
      </div>

      <div className={rule.enabled ? '' : 'opacity-40 pointer-events-none'}>
        {/* Track count */}
        <p className="text-xs text-[var(--color-text-secondary)] uppercase tracking-wide mb-2">
          Şarkı sayısı
        </p>
        <div className="flex gap-2">
          {TRACK_COUNT_OPTIONS.map((n) => (
            <button
              key={n}
              onClick={() => save({ track_count: n })}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                rule.track_count === n
                  ? 'border-[var(--color-accent)] bg-[var(--color-accent)] text-black'
                  : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]'
              }`}
            >
              {n}
            </button>
          ))}
        </div>

        {/* Target platforms */}
        <p className="text-xs text-[var(--color-text-secondary)] uppercase tracking-wide mt-4 mb-2">
          Hedef platformlar
        </p>
        <div className="flex flex-wrap gap-2">
          {PLATFORM_OPTIONS.map(({ value, label, color }) => {
            const active = rule.target_platforms.includes(value)
            return (
              <button
                key={value}
                onClick={() => togglePlatform(value)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm border transition-colors ${
                  active
                    ? 'border-transparent text-white'
                    : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]'
                }`}
                style={active ? { backgroundColor: color } : {}}
              >
                {label}
              </button>
            )
          })}
        </div>
        {rule.target_platforms.length === 0 && (
          <p className="text-xs text-[var(--color-text-secondary)] mt-1.5">
            En az bir platform seç
          </p>
        )}

        {/* Name format (locked v1) */}
        <p className="text-xs text-[var(--color-text-secondary)] uppercase tracking-wide mt-4 mb-1">
          İsim formatı
        </p>
        <p className="text-sm text-[var(--color-text-primary)] opacity-60">
          Mayıs 2026 — Top {rule.track_count}{' '}
          <span className="text-xs text-[var(--color-text-secondary)]">· yakında özelleştirilebilir</span>
        </p>

        {/* Last run */}
        {rule.last_run_at && (
          <p className="text-xs text-[var(--color-text-secondary)] mt-3">
            Son çalışma:{' '}
            {new Date(rule.last_run_at).toLocaleDateString('tr-TR', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </p>
        )}
      </div>

      {feedback && (
        <p className={`text-xs mt-1 ${feedback.ok ? 'text-green-500' : 'text-red-400'}`}>
          {feedback.msg}
        </p>
      )}
    </div>
  )
}
