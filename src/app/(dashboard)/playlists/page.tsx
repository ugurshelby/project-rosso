import type { Metadata } from 'next'
import { Music, FolderOpen, Plus } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { triggerUserRefresh } from '@/lib/sync/trigger-refresh'
import { createClient } from '@/lib/supabase/server'
import { PlaylistHero } from '@/components/playlists/playlist-hero'
import { PlaylistWorkspace } from '@/components/playlists/playlist-workspace'
import type { Platform } from '@rosso/shared-types'
import Link from 'next/link'
import styles from '@/components/playlists/playlists.module.css'

export const metadata: Metadata = {
  title: 'Çalma listeleri — Rosso',
}

export default async function PlaylistsPage() {
  const user = await requireAuth()

  // FAZ 2: playlist'leri arka planda tazele (fire-and-forget).
  void triggerUserRefresh(user.id, 'playlists')

  const supabase = await createClient()

  const [{ data: playlists }, { data: connections }, { data: autoRules }, { count: syncRuleCount }] =
    await Promise.all([
      supabase
        .from('playlists')
        .select('id, name, platform, track_count, cover_url, synced_at, platform_id')
        .eq('user_id', user.id)
        .order('name'),
      supabase
        .from('platform_connections')
        .select('platform')
        .eq('user_id', user.id)
        .eq('is_active', true),
      // Araçlar bölümünün özeti (FAZ UI-3 Parça 5) — otomasyon durumu.
      supabase
        .from('auto_playlist_rules')
        .select('enabled')
        .eq('user_id', user.id)
        .eq('rule_type', 'top_month')
        .limit(1),
      supabase
        .from('sync_rules')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('enabled', true),
    ])

  const list = playlists ?? []
  const connectedPlatforms = new Set((connections ?? []).map((c) => c.platform))
  const totalTracks = list.reduce((sum, p) => sum + (p.track_count ?? 0), 0)
  const platformCount = new Set(list.map((p) => p.platform)).size
  const hasConnections = connectedPlatforms.size > 0
  const canMigrate = connectedPlatforms.size >= 2

  return (
    <>
      {/* FAZ UI-4: ortak PageHeader + ayrı istatistik çubuğu yerine tek hero.
          Sayılar artık başlığın SAĞINDA (masaüstü) / ALTINDA (mobil). */}
      <PlaylistHero
        playlistCount={list.length}
        platformCount={platformCount}
        trackCount={totalTracks}
      />

      {list.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>
            {hasConnections ? (
              <FolderOpen size={40} strokeWidth={1} />
            ) : (
              <Music size={40} strokeWidth={1} />
            )}
          </div>
          <h2 className={styles.emptyTitle}>
            {hasConnections ? 'Henüz playlist yok' : 'Platform bağlantısı gerekli'}
          </h2>
          <p className={styles.emptyDesc}>
            {hasConnections
              ? 'Platform\'larından playlist senkronizasyonu başlatmak için veri bölümüne git.'
              : 'Playlist\'lerini burada yönetmek için en az bir platformu bağlamalısın.'}
          </p>
          <div className={styles.emptyActions}>
            {hasConnections ? (
              <Link href="/data" className={styles.emptyActionPrimary}>
                <Plus size={14} />
                Senkronizasyon başlat
              </Link>
            ) : (
              <Link href="/data" className={styles.emptyActionPrimary}>
                Platform bağla
              </Link>
            )}
          </div>
          <div className={styles.dropZone} aria-label="Playlist sürükle bırak alanı">
            <span className={styles.dropZoneText}>Playlist dosyası sürükle & bırak</span>
            <span className={styles.dropZoneSubtext}>yakında</span>
          </div>
        </div>
      ) : (
        /* Araçlar sayfanın ALTINDA. Taşıma düğmesi de FAZ UI-4'te oraya indi,
           ama seçim çubuğu yukarıda kalmalı → durum Workspace'te paylaşılıyor. */
        <PlaylistWorkspace
          playlists={list}
          connectedPlatforms={Array.from(connectedPlatforms) as Platform[]}
          canMigrate={canMigrate}
          autoPlaylistEnabled={autoRules?.[0]?.enabled ?? false}
          activeSyncRules={syncRuleCount ?? 0}
        />
      )}
    </>
  )
}
