'use client'

import { useState, useTransition } from 'react'
import styles from '@/app/(dashboard)/settings/automations/automations.module.css'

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
    <div className={styles.card}>
      {/* Header — title + toggle */}
      <div className={styles.cardHeader}>
        <div className={styles.cardHeaderLeft}>
          <h3 className={styles.cardTitle}>Aylık Top Playlist</h3>
          <p className={styles.cardSubtitle}>
            Her ayın 1&apos;inde çalışır — bir önceki ayın en çok dinlenenleri
          </p>
        </div>

        <label className={styles.toggle} aria-label="Aylık playlist otomasyonunu aç/kapat">
          <input
            type="checkbox"
            className={styles.toggleInput}
            checked={rule.enabled}
            onChange={(e) => save({ enabled: e.target.checked })}
            disabled={isSaving}
          />
          <div className={styles.toggleTrack} />
          <div className={styles.toggleThumb} />
        </label>
      </div>

      {/* Content — disabled when off */}
      <div className={`${styles.fieldGroup} ${rule.enabled ? '' : styles.disabled}`}>
        {/* Track count */}
        <div>
          <span className={styles.fieldLabel}>Şarkı sayısı</span>
          <div className={styles.chipGroup}>
            {TRACK_COUNT_OPTIONS.map((n) => (
              <button
                key={n}
                onClick={() => save({ track_count: n })}
                className={`${styles.chip} ${rule.track_count === n ? styles.chipActive : ''}`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        {/* Platform */}
        <div>
          <span className={styles.fieldLabel}>Hedef platformlar</span>
          <div className={styles.chipGroup}>
            {PLATFORM_OPTIONS.map(({ value, label, color }) => {
              const active = rule.target_platforms.includes(value)
              return (
                <button
                  key={value}
                  onClick={() => togglePlatform(value)}
                  className={`${styles.chip} ${active ? styles.chipActive : ''}`}
                >
                  <span
                    className={styles.platformDot}
                    style={{ background: color }}
                    aria-hidden
                  />
                  {label}
                </button>
              )
            })}
          </div>
          {rule.target_platforms.length === 0 && (
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', marginTop: 'var(--space-2)' }}>
              En az bir platform seç
            </p>
          )}
        </div>

        {/* Name preview */}
        <div>
          <span className={styles.fieldLabel}>İsim formatı</span>
          <div className={styles.previewRow}>
            <span className={styles.previewLabel}>Örnek</span>
            <span className={styles.previewValue}>
              Haziran 2026 — Top {rule.track_count}
            </span>
            <span className={styles.previewSoon}>Yakında özelleştirilebilir</span>
          </div>
        </div>

        {/* Last run */}
        {rule.last_run_at && (
          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)' }}>
            Son çalışma:{' '}
            {new Date(rule.last_run_at).toLocaleDateString('tr-TR', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </p>
        )}
      </div>

      {/* Feedback */}
      {feedback && (
        <p className={`${styles.feedback} ${feedback.ok ? styles.feedbackOk : styles.feedbackErr}`}>
          {feedback.msg}
        </p>
      )}
    </div>
  )
}
