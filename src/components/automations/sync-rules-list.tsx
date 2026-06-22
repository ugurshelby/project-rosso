'use client'

import { useState, useTransition } from 'react'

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

const STATUS_COLORS: Record<string, string> = {
  success: 'text-green-500',
  partial: 'text-amber-500',
  failed: 'text-red-400',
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
      <div className="text-center py-10">
        <p className="text-[var(--color-text-secondary)] text-sm">
          Henüz sync kuralı yok. Playlist detayından bir playlist için sync aç.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {rules.map((rule) => {
        const runs = runsForRule(rule.id)
        return (
          <div key={rule.id} className="card space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm text-[var(--color-text-primary)]">
                  Playlist ID: <span className="font-mono text-xs opacity-60">{rule.playlist_id}</span>
                </p>
                <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                  {rule.target_platforms.join(', ')} ·{' '}
                  {rule.last_synced_at
                    ? `Son sync: ${new Date(rule.last_synced_at).toLocaleDateString('tr-TR')}`
                    : 'Henüz sync yok'}
                </p>
              </div>

              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={rule.enabled}
                  onChange={(e) => toggleRule(rule.id, e.target.checked)}
                />
                <div className="w-11 h-6 bg-[var(--color-border)] rounded-full peer
                  peer-checked:bg-[var(--color-accent)]
                  after:content-[''] after:absolute after:top-0.5 after:left-0.5
                  after:bg-white after:rounded-full after:h-5 after:w-5
                  after:transition-all peer-checked:after:translate-x-5" />
              </label>
            </div>

            {/* Conflict policy */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--color-text-secondary)]">Çakışma:</span>
              {(['source_wins', 'union', 'manual'] as const).map((policy) => (
                <button
                  key={policy}
                  onClick={() => updatePolicy(rule.id, policy)}
                  className={`text-xs px-2 py-1 rounded border transition-colors ${
                    rule.conflict_policy === policy
                      ? 'border-[var(--color-accent)] text-[var(--color-accent)]'
                      : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]'
                  }`}
                >
                  {POLICY_LABELS[policy]}
                </button>
              ))}
            </div>

            {/* Recent runs */}
            {runs.length > 0 && (
              <div className="border-t border-[var(--color-border)] pt-2 space-y-1">
                {runs.map((run) => (
                  <div key={run.id} className="flex items-center gap-3 text-xs text-[var(--color-text-secondary)]">
                    <span className={STATUS_COLORS[run.status] ?? ''}>{run.status}</span>
                    <span>+{run.added} / -{run.removed}</span>
                    {run.skipped_removals > 0 && (
                      <span className="text-amber-500">{run.skipped_removals} silme atlandı</span>
                    )}
                    <span className="ml-auto">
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
