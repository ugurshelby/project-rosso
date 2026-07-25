import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, ListMusic, RefreshCw } from 'lucide-react'
import { AutoPlaylistRule, type AutoPlaylistRuleData } from '@/components/automations/auto-playlist-rule'
import { SyncRulesList } from '@/components/automations/sync-rules-list'
import styles from './automations.module.css'

export default async function AutomationsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Aylık + yıllık kuralların ikisini de çek (denetim 2026-07-21: eski kod
  // yalnız top_month çekiyordu, yıllık motor UI'da hiç görünmüyordu).
  const { data: playlistRules } = await supabase
    .from('auto_playlist_rules')
    .select('*')
    .eq('user_id', user.id)
    .in('rule_type', ['top_month', 'top_year'])

  function normalizeRule(
    rawRule: AutoPlaylistRuleData | null,
  ): AutoPlaylistRuleData | null {
    return rawRule
      ? { ...rawRule, track_count: (rawRule.track_count as 20 | 50 | 100) ?? 50 }
      : null
  }

  const rules = (playlistRules ?? []) as AutoPlaylistRuleData[]
  const monthlyRule = normalizeRule(
    rules.find((r) => r.rule_type === 'top_month') ?? null,
  )
  const yearlyRule = normalizeRule(
    rules.find((r) => r.rule_type === 'top_year') ?? null,
  )

  const { data: syncRules } = await supabase
    .from('sync_rules')
    .select('id, playlist_id, target_platforms, conflict_policy, enabled, last_synced_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  // KATMAN 5: kural kartları isimsiz/kapaksızdı (yalnız ID kırpması). Playlist
  // metadata'sını AYRI sorguyla çek (FK-join tip çıkarımına güvenmeden) → map'le.
  const rulePlaylistIds = [...new Set((syncRules ?? []).map((r) => r.playlist_id))]
  const { data: rulePlaylists } = rulePlaylistIds.length
    ? await supabase
        .from('playlists')
        .select('id, name, cover_url, platform')
        .in('id', rulePlaylistIds)
    : { data: [] }
  const playlistMeta = new Map(
    (rulePlaylists ?? []).map((p) => [p.id, p]),
  )

  const ruleIds = (syncRules ?? []).map((r) => r.id)
  const { data: syncRuns } = ruleIds.length
    ? await supabase
        .from('sync_runs')
        .select('id, rule_id, status, added, removed, skipped_removals, ran_at')
        .in('rule_id', ruleIds)
        .order('ran_at', { ascending: false })
        .limit(20)
    : { data: [] }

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
    <div className={styles.page}>
      {/* ── Hero ── */}
      <header className={styles.hero}>
        <Link href="/settings" className={styles.heroBack}>
          <ArrowLeft size={14} strokeWidth={1.75} aria-hidden />
          Ayarlar
        </Link>
        <h1 className={styles.heroTitle}>Otomasyonlar</h1>
        <p className={styles.heroDesc}>
          Aylık ve yıllık playlist üretimi ile platform senkronizasyon kuralları.
          Bir kez ayarla, Rosso halleder.
        </p>
      </header>

      {/* ── Otomatik Top Playlist (aylık + yıllık) ── */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <span className={styles.sectionLabel}>
            <ListMusic size={13} strokeWidth={1.75} aria-hidden />
            Otomatik Top Playlist
          </span>
        </div>

        <AutoPlaylistRule variant="monthly" initialRule={monthlyRule} />
        <AutoPlaylistRule variant="yearly" initialRule={yearlyRule} />

        {(autoRuns ?? []).length > 0 && (
          <div className={styles.runsList}>
            <p className={styles.runsTitle}>Son üretimler</p>
            {(autoRuns ?? []).map((run: {
              id: string
              platform: string
              status: string
              track_count: number
              ran_at: string
            }) => (
              <div key={run.id} className={styles.runRow}>
                <span className={styles.runPlatform}>
                  {run.platform === 'spotify'
                    ? 'Spotify'
                    : run.platform === 'apple_music'
                    ? 'Apple Music'
                    : run.platform === 'yt_music'
                    ? 'YouTube Music'
                    : run.platform.replace('_', ' ')}
                </span>
                <span
                  className={`${styles.runStatus} ${
                    run.status === 'completed'
                      ? styles.statusOk
                      : run.status === 'partial'
                      ? styles.statusPartial
                      : styles.statusFail
                  }`}
                >
                  {run.status === 'completed'
                    ? 'Tamamlandı'
                    : run.status === 'partial'
                    ? 'Kısmen'
                    : 'Başarısız'}
                </span>
                <span>{run.track_count} şarkı</span>
                <span className={styles.runMeta}>
                  {new Date(run.ran_at).toLocaleDateString('tr-TR')}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── Senkronizasyon Kuralları ── */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <span className={styles.sectionLabel}>
            <RefreshCw size={13} strokeWidth={1.75} aria-hidden />
            Senkronizasyon Kuralları
          </span>
          <span className={styles.sectionHint}>
            Playlist detayından yönetilir
          </span>
        </div>

        <SyncRulesList
          initialRules={(syncRules ?? []).map((r) => {
            const pl = playlistMeta.get(r.playlist_id)
            return {
              id: r.id,
              playlist_id: r.playlist_id,
              target_platforms: r.target_platforms,
              conflict_policy: r.conflict_policy as 'source_wins' | 'union' | 'manual',
              enabled: r.enabled,
              last_synced_at: r.last_synced_at,
              playlist_name: pl?.name ?? null,
              playlist_cover: pl?.cover_url ?? null,
              playlist_platform: pl?.platform ?? null,
            }
          })}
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
