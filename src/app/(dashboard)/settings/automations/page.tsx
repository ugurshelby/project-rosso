import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { PageHeader } from '@/components/ui/page-header'
import { MonthlyPlaylistRule } from '@/components/automations/monthly-playlist-rule'
import { SyncRulesList } from '@/components/automations/sync-rules-list'

export default async function AutomationsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Fetch auto-playlist rule (top_month, at most one per user in v1)
  const { data: playlistRules } = await supabase
    .from('auto_playlist_rules')
    .select('*')
    .eq('user_id', user.id)
    .eq('rule_type', 'top_month')
    .limit(1)

  const rawRule = playlistRules?.[0] ?? null
  const monthlyRule = rawRule
    ? {
        ...rawRule,
        track_count: (rawRule.track_count as 20 | 50 | 100) ?? 50,
      }
    : null

  // Fetch sync rules
  const { data: syncRules } = await supabase
    .from('sync_rules')
    .select('id, playlist_id, target_platforms, conflict_policy, enabled, last_synced_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  // Fetch recent sync runs for those rules
  const ruleIds = (syncRules ?? []).map((r) => r.id)
  const { data: syncRuns } = ruleIds.length
    ? await supabase
        .from('sync_runs')
        .select('id, rule_id, status, added, removed, skipped_removals, ran_at')
        .in('rule_id', ruleIds)
        .order('ran_at', { ascending: false })
        .limit(20)
    : { data: [] }

  // Fetch recent auto-playlist runs
  const autoRuleIds = (playlistRules ?? []).map((r: { id: string }) => r.id)
  const { data: autoRuns } = autoRuleIds.length
    ? await supabase
        .from('auto_playlist_runs')
        .select('id, rule_id, platform, status, track_count, ran_at')
        .in('rule_id', autoRuleIds)
        .order('ran_at', { ascending: false })
        .limit(5)
    : { data: [] }

  return (
    <div className="max-w-2xl mx-auto py-8 px-4 space-y-10">
      <PageHeader
        title="Otomasyonlar"
        subtitle="Aylık playlist üretimi ve senkronizasyon kuralları"
      />

      {/* ── Monthly Top Playlist ─────────────────────────────────────────── */}
      <section>
        <h2 className="text-sm font-semibold uppercase tracking-widest text-(--color-text-secondary) mb-4">
          Aylık Top Playlist
        </h2>
        <MonthlyPlaylistRule initialRule={monthlyRule} />

        {/* Recent auto-playlist runs */}
        {(autoRuns ?? []).length > 0 && (
          <div className="mt-4 space-y-1.5">
            <p className="text-xs text-(--color-text-secondary) uppercase tracking-wide">
              Son üretimler
            </p>
            {(autoRuns ?? []).map((run: {
              id: string
              platform: string
              status: string
              track_count: number
              ran_at: string
            }) => (
              <div
                key={run.id}
                className="flex items-center gap-3 text-xs text-(--color-text-secondary)"
              >
                <span className="capitalize">{run.platform.replace('_', ' ')}</span>
                <span
                  className={
                    run.status === 'completed'
                      ? 'text-green-500'
                      : run.status === 'partial'
                      ? 'text-amber-500'
                      : 'text-red-400'
                  }
                >
                  {run.status}
                </span>
                <span>{run.track_count} şarkı</span>
                <span className="ml-auto">
                  {new Date(run.ran_at).toLocaleDateString('tr-TR')}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── Sync Kuralları ───────────────────────────────────────────────── */}
      <section>
        <h2 className="text-sm font-semibold uppercase tracking-widest text-(--color-text-secondary) mb-4">
          Senkronizasyon Kuralları
        </h2>
        <p className="text-sm text-(--color-text-secondary) mb-4">
          Playlist detayından açılan sync kuralları burada merkezi olarak yönetilir.
        </p>
        <SyncRulesList
          initialRules={(syncRules ?? []) as Array<{
            id: string
            playlist_id: string
            target_platforms: string[]
            conflict_policy: 'source_wins' | 'union' | 'manual'
            enabled: boolean
            last_synced_at: string | null
          }>}
          initialRuns={(syncRuns ?? []) as Array<{
            id: string
            rule_id: string
            status: string
            added: number
            removed: number
            skipped_removals: number
            ran_at: string
          }>}
        />
      </section>
    </div>
  )
}
