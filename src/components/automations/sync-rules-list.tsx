'use client'

import { useState, useTransition } from 'react'
import styles from '@/app/(dashboard)/settings/automations/automations.module.css'

interface SyncRule {
  id: string
  playlist_id: string
  target_platforms: string[]
  conflict_policy: 'source_wins' | 'union' | 'manual'
  enabled: boolean
  last_synced_at: string | null
  // KATMAN 5: playlist kimliği (join'den) — kart artık isimsiz/kapaksız değil.
  playlist_name: string | null
  playlist_cover: string | null
  playlist_platform: string | null
}

interface SyncRun {
  id: string
  rule_id: string
  status: string
  added: number
  removed: number
  skipped_removals: number
  ran_at: string
}

interface Props {
  initialRules: SyncRule[]
  initialRuns: SyncRun[]
}

const RUN_STATUS_LABELS: Record<string, string> = {
  success: 'Başarılı',
  partial: 'Kısmen',
  failed: 'Başarısız',
  completed: 'Tamamlandı',
}

const PLATFORM_LABELS: Record<string, string> = {
  spotify: 'Spotify',
  apple_music: 'Apple Music',
  yt_music: 'YouTube Music',
}

const POLICY_LABELS: Record<string, string> = {
  source_wins: 'Kaynak kazanır',
  union: 'Birleştir',
  manual: 'Manuel',
}

export function SyncRulesList({ initialRules, initialRuns }: Props) {
  const [rules, setRules] = useState(initialRules)
  const [, startTransition] = useTransition()

  function toggleRule(ruleId: string, enabled: boolean) {
    setRules((prev) =>
      prev.map((r) => (r.id === ruleId ? { ...r, enabled } : r)),
    )
    startTransition(async () => {
      await fetch(`/api/playlists/sync-rule?id=${ruleId}`, {
        method: enabled ? 'POST' : 'DELETE',
      })
    })
  }

  function updatePolicy(ruleId: string, policy: SyncRule['conflict_policy']) {
    setRules((prev) =>
      prev.map((r) => (r.id === ruleId ? { ...r, conflict_policy: policy } : r)),
    )
    startTransition(async () => {
      await fetch('/api/playlists/sync-rule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rule_id: ruleId, conflict_policy: policy }),
      })
    })
  }

  const runsForRule = (ruleId: string) =>
    initialRuns.filter((run) => run.rule_id === ruleId).slice(0, 3)

  if (rules.length === 0) {
    return (
      <div className={styles.syncEmpty}>
        Henüz senkronizasyon kuralı yok.
        <br />
        Playlist detayından bir playlist için eşitlemeyi aç.
      </div>
    )
  }

  return (
    <div>
      {rules.map((rule) => {
        const runs = runsForRule(rule.id)
        return (
          <div key={rule.id} className={styles.syncRuleCard}>
            <div className={styles.syncRuleRow}>
              <div className={styles.syncRuleIdentity}>
                {/* KATMAN 5: kapak + ad + platform rozeti (eski: "Playlist a1b2c3…"). */}
                {rule.playlist_cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={rule.playlist_cover}
                    alt=""
                    className={styles.syncRuleCover}
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <span className={styles.syncRuleCoverFallback} aria-hidden />
                )}
                <div>
                  <p className={styles.syncRuleTitle}>
                    {rule.playlist_name ?? (
                      <span className={styles.syncRuleId}>Playlist {rule.playlist_id.slice(0, 8)}…</span>
                    )}
                    {rule.playlist_platform && (
                      <span className={styles.syncRulePlatform}>
                        {PLATFORM_LABELS[rule.playlist_platform] ?? rule.playlist_platform}
                      </span>
                    )}
                  </p>
                  <p className={styles.syncRuleDesc}>
                    {rule.target_platforms.map((p) => PLATFORM_LABELS[p] ?? p).join(', ')}
                    {' · '}
                    {rule.last_synced_at
                      ? `Son eşitleme: ${new Date(rule.last_synced_at).toLocaleDateString('tr-TR')}`
                      : 'Henüz eşitleme yok'}
                  </p>
                </div>
              </div>

              <label
                className={styles.toggle}
                aria-label={`Eşitleme kuralını ${rule.enabled ? 'devre dışı bırak' : 'etkinleştir'}`}
              >
                <input
                  type="checkbox"
                  className={styles.toggleInput}
                  checked={rule.enabled}
                  onChange={(e) => toggleRule(rule.id, e.target.checked)}
                />
                <div className={styles.toggleTrack} />
                <div className={styles.toggleThumb} />
              </label>
            </div>

            {/* Conflict policy */}
            <div className={styles.policyGroup}>
              <span className={styles.policyLabel}>Çakışma:</span>
              {(['source_wins', 'union', 'manual'] as const).map((policy) => (
                <button
                  key={policy}
                  onClick={() => updatePolicy(rule.id, policy)}
                  className={`${styles.policyBtn} ${
                    rule.conflict_policy === policy ? styles.policyBtnActive : ''
                  }`}
                >
                  {POLICY_LABELS[policy]}
                </button>
              ))}
            </div>

            {/* Recent runs */}
            {runs.length > 0 && (
              <div className={styles.runsListTight}>
                <p className={styles.runsTitle}>Son çalışmalar</p>
                {runs.map((run) => (
                  <div key={run.id} className={styles.runRow}>
                    <span
                      className={`${styles.runStatus} ${
                        run.status === 'success'
                          ? styles.statusOk
                          : run.status === 'partial'
                          ? styles.statusPartial
                          : styles.statusFail
                      }`}
                    >
                      {RUN_STATUS_LABELS[run.status] ?? run.status}
                    </span>
                    <span>
                      {run.added === 0 && run.removed === 0
                        ? 'Değişiklik yok'
                        : `+${run.added} / -${run.removed}`}
                    </span>
                    {run.skipped_removals > 0 && (
                      <span className={styles.statusPartial}>
                        {run.skipped_removals} silme atlandı
                      </span>
                    )}
                    <span className={styles.runMeta}>
                      {new Date(run.ran_at).toLocaleDateString('tr-TR')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
