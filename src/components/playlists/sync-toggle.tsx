'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import styles from './sync-toggle.module.css'

type ConflictPolicy = 'source_wins' | 'union' | 'manual'
type Platform = 'spotify' | 'apple_music' | 'yt_music'

interface SyncRule {
  id: string
  target_platforms: string[]
  conflict_policy: ConflictPolicy
  enabled: boolean
  last_synced_at: string | null
}

interface SyncToggleProps {
  playlistId: string
  playlistPlatform: string
  initialRule: SyncRule | null
  connectedPlatforms: string[]
}

const PLATFORM_LABELS: Record<string, string> = {
  spotify: 'Spotify',
  apple_music: 'Apple Music',
  yt_music: 'YouTube Music',
}

const PLATFORM_COLORS: Record<string, string> = {
  spotify: 'var(--color-spotify)',
  apple_music: 'var(--color-apple)',
  yt_music: 'var(--color-yt-music)',
}

const CONFLICT_LABELS: Record<ConflictPolicy, string> = {
  source_wins: 'Kaynak kazanır',
  union: 'Birleştir',
  manual: 'Manuel onayla',
}

export function SyncToggle({
  playlistId,
  playlistPlatform,
  initialRule,
  connectedPlatforms,
}: SyncToggleProps) {
  const [rule, setRule] = useState<SyncRule | null>(initialRule)
  const [isExpanded, setIsExpanded] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Available target platforms (not the source playlist's own platform)
  const targetOptions = connectedPlatforms.filter((p) => p !== playlistPlatform)

  const [selectedTargets, setSelectedTargets] = useState<Set<string>>(
    new Set(rule?.target_platforms ?? []),
  )
  const [conflictPolicy, setConflictPolicy] = useState<ConflictPolicy>(
    rule?.conflict_policy ?? 'source_wins',
  )

  const isEnabled = rule?.enabled ?? false

  const toggleTarget = (platform: string) => {
    setSelectedTargets((prev) => {
      const next = new Set(prev)
      if (next.has(platform)) next.delete(platform)
      else next.add(platform)
      return next
    })
  }

  const handleSave = async () => {
    if (selectedTargets.size === 0) return
    setIsSaving(true)
    setError(null)

    try {
      const res = await fetch(`/api/playlists/${playlistId}/sync-rule`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetPlatforms: [...selectedTargets],
          conflictPolicy,
          enabled: true,
        }),
      })

      const data = (await res.json()) as { rule?: SyncRule; error?: string }
      if (!res.ok || data.error) {
        setError(data.error ?? 'Kaydedilemedi')
        return
      }
      if (data.rule) {
        setRule(data.rule)
        setIsExpanded(false)
      }
    } catch {
      setError('Bağlantı hatası — tekrar dene')
    } finally {
      setIsSaving(false)
    }
  }

  const handleToggle = async () => {
    if (!rule) {
      setIsExpanded(true)
      return
    }
    setIsSaving(true)
    setError(null)
    try {
      const res = await fetch(`/api/playlists/${playlistId}/sync-rule`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetPlatforms: rule.target_platforms,
          conflictPolicy: rule.conflict_policy,
          enabled: !rule.enabled,
        }),
      })
      const data = (await res.json()) as { rule?: SyncRule; error?: string }
      if (data.rule) setRule(data.rule)
      else if (data.error) setError(data.error)
    } catch {
      setError('Bağlantı hatası')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    setIsSaving(true)
    setError(null)
    try {
      await fetch(`/api/playlists/${playlistId}/sync-rule`, { method: 'DELETE' })
      setRule(null)
      setSelectedTargets(new Set())
      setIsExpanded(false)
    } catch {
      setError('Bağlantı hatası')
    } finally {
      setIsSaving(false)
    }
  }

  if (targetOptions.length === 0) {
    return (
      <div className={styles.card}>
        <p className={styles.hint}>
          Senkronizasyon için başka bir platform bağlamalısın.
        </p>
      </div>
    )
  }

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <span className={styles.label}>Tüm platformlarda senkronize et</span>
          {rule?.last_synced_at && (
            <span className={styles.lastSync}>
              Son sync:{' '}
              {new Date(rule.last_synced_at).toLocaleString('tr-TR', {
                dateStyle: 'short',
                timeStyle: 'short',
              })}
            </span>
          )}
        </div>
        {/* Toggle switch */}
        <button
          type="button"
          role="switch"
          aria-checked={isEnabled}
          className={`${styles.toggle} ${isEnabled ? styles.toggleOn : ''}`}
          disabled={isSaving}
          onClick={handleToggle}
          aria-label="Sync aç/kapat"
        >
          <span className={styles.toggleThumb} />
        </button>
      </div>

      {/* Status row */}
      {rule && !isExpanded && (
        <div className={styles.statusRow}>
          <div className={styles.targetChips}>
            {rule.target_platforms.map((p) => (
              <span key={p} className={styles.chip}>
                <span className={styles.chipDot} style={{ background: PLATFORM_COLORS[p] }} />
                {PLATFORM_LABELS[p]}
              </span>
            ))}
          </div>
          <span className={styles.policy}>{CONFLICT_LABELS[rule.conflict_policy]}</span>
          <button type="button" className={styles.editBtn} onClick={() => setIsExpanded(true)}>
            Düzenle
          </button>
        </div>
      )}

      {/* Config form */}
      {(!rule || isExpanded) && (
        <div className={styles.config}>
          <div className={styles.configGroup}>
            <span className={styles.configLabel}>Hedef platformlar</span>
            <div className={styles.platformList}>
              {targetOptions.map((p) => (
                <label key={p} className={styles.platformOption}>
                  <input
                    type="checkbox"
                    checked={selectedTargets.has(p)}
                    onChange={() => toggleTarget(p)}
                    aria-label={PLATFORM_LABELS[p] ?? p}
                  />
                  <span className={styles.platformDot} style={{ background: PLATFORM_COLORS[p] }} />
                  <span>{PLATFORM_LABELS[p]}</span>
                </label>
              ))}
            </div>
          </div>

          <div className={styles.configGroup}>
            <span className={styles.configLabel}>Çakışma politikası</span>
            <select
              className={styles.select}
              value={conflictPolicy}
              onChange={(e) => setConflictPolicy(e.target.value as ConflictPolicy)}
              aria-label="Çakışma politikası"
            >
              {(Object.entries(CONFLICT_LABELS) as [ConflictPolicy, string][]).map(([v, l]) => {
                const hasApple = selectedTargets.has('apple_music')
                if (v === 'source_wins' && hasApple) return null
                return (
                  <option key={v} value={v}>
                    {l}
                  </option>
                )
              })}
            </select>
            {selectedTargets.has('apple_music') && (
              <p className={styles.appleNote}>
                Apple Music hedef olduğunda kaynak-kazanır seçilemez — Apple yalnızca ekleme yapar, silmez.
              </p>
            )}
          </div>

          {error && <p className={styles.error}>{error}</p>}

          <div className={styles.actions}>
            {rule && (
              <Button variant="danger" size="sm" onClick={handleDelete} disabled={isSaving}>
                Kuralı sil
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsExpanded(false)}
              disabled={isSaving}
            >
              İptal
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSave}
              disabled={isSaving || selectedTargets.size === 0}
            >
              {isSaving ? 'Kaydediliyor...' : 'Kaydet'}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
