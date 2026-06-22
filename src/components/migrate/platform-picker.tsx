'use client'

import type { MigrationPlatform } from '@/lib/migration/engine'
import styles from './migrate.module.css'

const PLATFORMS: { value: MigrationPlatform; label: string; color: string }[] = [
  { value: 'spotify', label: 'Spotify', color: 'var(--color-spotify)' },
  { value: 'apple_music', label: 'Apple Music', color: 'var(--color-apple)' },
  { value: 'yt_music', label: 'YouTube Music', color: 'var(--color-yt-music)' },
]

interface PlatformPickerProps {
  label: string
  value: MigrationPlatform | null
  exclude?: MigrationPlatform | null
  onChange: (p: MigrationPlatform) => void
}

export function PlatformPicker({ label, value, exclude, onChange }: PlatformPickerProps) {
  return (
    <div className={styles.pickerGroup}>
      <span className={styles.pickerLabel}>{label}</span>
      <div className={styles.pickerOptions}>
        {PLATFORMS.map((p) => {
          const disabled = p.value === exclude
          const selected = p.value === value
          return (
            <button
              key={p.value}
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              className={`${styles.pickerOption} ${selected ? styles.pickerSelected : ''} ${disabled ? styles.pickerDisabled : ''}`}
              onClick={() => onChange(p.value)}
            >
              <span className={styles.pickerDot} style={{ background: p.color }} aria-hidden />
              {p.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
