import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft, ListMusic, RefreshCw, Plus } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { AutoPlaylistRule, type AutoPlaylistRuleData } from '@/components/automations/auto-playlist-rule'
import { SyncRulesList } from '@/components/automations/sync-rules-list'
import styles from '@/app/(dashboard)/playlists/create/automations.module.css'

/**
 * `/settings/automations` — OTOMASYON YÖNETİMİ.
 *
 * 🔄 2026-08-15 (P4.1): Bu sayfa eskiden `/playlists/create`'e 308 ile
 * yönlendiriyordu; ayarlardan gelen kullanıcı "Playlist oluştur" formu
 * buluyordu (2026-08-14 kullanıcı testi, Ş-33).
 *
 * Efendim'in kararı: *"Bunlar birbirine benzer ama FARKLI iki sayfa. Biri
 * sadece otomatik playlistleri düzenleme/kontrol etmek için, diğeri playlist
 * oluşturmak için… Tek seferlik playlist oluşturmanın burada işi yok."*
 *
 *   → BURASI: hazır otomasyonları yönetir (aç/kapat · şarkı sayısı ·
 *     sıralama ölçütü · senkron kuralları · silme)
 *   → `/playlists/create`: tek seferlik playlist üretimi (parametreli)
 */
export default async function AutomationsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: playlistRules } = await supabase
    .from('auto_playlist_rules')
    .select('*')
    .eq('user_id', user.id)
    .in('rule_type', ['top_month', 'top_year'])

  function normalizeRule(
    rawRule: AutoPlaylistRuleData | null,
  ): AutoPlaylistRuleData | null {
    return rawRule
      ? {
          ...rawRule,
          track_count: (rawRule.track_count as 20 | 50 | 100) ?? 50,
          sort_by: (rawRule.sort_by as 'plays' | 'duration') ?? 'plays',
        }
      : null
  }

  const rules = (playlistRules ?? []) as AutoPlaylistRuleData[]
  const monthlyRule = normalizeRule(rules.find((r) => r.rule_type === 'top_month') ?? null)
  const yearlyRule = normalizeRule(rules.find((r) => r.rule_type === 'top_year') ?? null)

  const { data: syncRules } = await supabase
    .from('sync_rules')
    .select('id, playlist_id, target_platforms, conflict_policy, enabled, last_synced_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  const rulePlaylistIds = [...new Set((syncRules ?? []).map((r) => r.playlist_id))]
  const { data: rulePlaylists } = rulePlaylistIds.length
    ? await supabase
        .from('playlists')
        .select('id, name, cover_url, platform')
        .in('id', rulePlaylistIds)
    : { data: [] }
  const playlistMeta = new Map((rulePlaylists ?? []).map((p) => [p.id, p]))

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
      <header className={styles.hero}>
        <Link href="/settings" className={styles.heroBack}>
          <ArrowLeft size={14} strokeWidth={1.75} aria-hidden />
          Ayarlar
        </Link>
        <h1 className={styles.heroTitle}>Otomasyonlar</h1>
        <p className={styles.heroDesc}>
          Bir kez ayarla, Rosso senin için üretsin. Buradaki listeler kendi
          kendine yenilenir — tek seferlik bir liste yapmak istersen{' '}
          <Link href="/playlists/create" className={styles.heroInlineLink}>
            playlist oluştur
          </Link>
          .
        </p>
      </header>

      {/* ── Otomatik Top Playlist (aylık + yıllık) ── */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <span className={styles.sectionLabel}>
            <ListMusic size={13} strokeWidth={1.75} aria-hidden />
            Otomatik Top Playlist
          </span>
          <span className={styles.sectionHint}>Aç/kapat · şarkı sayısı · sıralama</span>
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
                  {run.platform === 'spotify' ? 'Spotify' : run.platform.replace('_', ' ')}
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
          <span className={styles.sectionHint}>Playlist detayından kurulur</span>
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

      {/* Tek seferlik üretim buradan DEĞİL — yönü açıkça göster. */}
      <section className={styles.section}>
        <Link href="/playlists/create" className={styles.crossLink}>
          <Plus size={15} strokeWidth={1.75} aria-hidden />
          <span>
            <strong>Tek seferlik playlist oluştur</strong>
            <span className={styles.crossLinkHint}>
              Tür, sanatçı ve dönem seçerek kendi listeni kur
            </span>
          </span>
        </Link>
      </section>
    </div>
  )
}
