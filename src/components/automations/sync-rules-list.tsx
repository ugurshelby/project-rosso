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
        Playlist detayından bir playlist için sync aç.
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
              <div>
                <p className={styles.cardTitle} style={{ marginBottom: 'var(--space-1)' }}>
                  Playlist{' '}
                  <span className={styles.syncRuleId}>{rule.playlist_id.slice(0, 8)}…</span>
                </p>
                <p className={styles.syncRuleDesc}>
                  {rule.target_platforms.join(', ')}
                  {' · '}
                  {rule.last_synced_at
                    ? `Son sync: ${new Date(rule.last_synced_at).toLocaleDateString('tr-TR')}`
                    : 'Henüz sync yok'}
                </p>
              </div>

              <label
                className={styles.toggle}
                aria-label={`Sync kuralını ${rule.enabled ? 'devre dışı bırak' : 'etkinleştir'}`}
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
              <div className={styles.runsList} style={{ marginTop: 'var(--space-3)' }}>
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
                      {run.status}
                    </span>
                    <span>+{run.added} / -{run.removed}</span>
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
