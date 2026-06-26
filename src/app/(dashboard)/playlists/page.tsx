import type { Metadata } from 'next'
import { Music, FolderOpen, Plus, ArrowLeftRight } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/ui/page-header'
import { PlaylistCard } from '@/components/playlists/playlist-card'
import { MigrateClient } from '@/app/(dashboard)/migrate/migrate-client'
import Link from 'next/link'
import styles from '@/components/playlists/playlists.module.css'

export const metadata: Metadata = {
  title: "Playlist'ler — Rosso",
}

export default async function PlaylistsPage() {
  const user = await requireAuth()
  const supabase = await createClient()

  const [{ data: playlists }, { data: connections }] = await Promise.all([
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
  ])

  const list = playlists ?? []
  const connectedPlatforms = new Set((connections ?? []).map((c) => c.platform))
  const totalTracks = list.reduce((sum, p) => sum + (p.track_count ?? 0), 0)
  const platformCount = new Set(list.map((p) => p.platform)).size
  const hasConnections = connectedPlatforms.size > 0
  const canMigrate = connectedPlatforms.size >= 2

  return (
    <>
      <PageHeader title="Playlist'ler" subtitle="Tüm platformlardaki kütüphanene" />

      {/* Stats */}
      {list.length > 0 && (
        <div className={styles.statBar}>
          <div className={styles.statItem}>
            <span className={styles.statValue}>{list.length}</span>
            <span className={styles.statLabel}>Playlist</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statValue}>{platformCount}</span>
            <span className={styles.statLabel}>Platform</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statValue}>{totalTracks.toLocaleString('tr-TR')}</span>
            <span className={styles.statLabel}>Şarkı</span>
          </div>
        </div>
      )}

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
        <div className={styles.grid}>
          {list.map((p) => (
            <PlaylistCard
              key={p.id}
              playlist={p}
              hasMismatch={!connectedPlatforms.has(p.platform)}
            />
          ))}
        </div>
      )}

      {/* ── Taşı section — platformlar arası taşıma ── */}
      <section className={styles.migrateSection} id="tasi" aria-label="Platformlar arası taşı">
        <div className={styles.migrateSectionHeader}>
          <div className={styles.migrateSectionIcon} aria-hidden="true">
            <ArrowLeftRight size={16} strokeWidth={1.5} />
          </div>
          <div>
            <h2 className={styles.migrateSectionTitle}>Platformlar Arası Taşı</h2>
            <p className={styles.migrateSectionSub}>Playlist&apos;lerini bir platformdan diğerine taşı</p>
          </div>
        </div>

        {canMigrate ? (
          <MigrateClient playlists={list.map(p => ({
            id: p.id,
            name: p.name,
            platform: p.platform,
            track_count: p.track_count,
            cover_url: p.cover_url,
          }))} />
        ) : (
          <div className={styles.migrateEmpty}>
            <p className={styles.migrateEmptyText}>
              Playlist taşıyabilmek için en az iki platformu bağlamalısın.
            </p>
            <Link href="/data" className={styles.migrateEmptyLink}>
              Platform bağla
            </Link>
          </div>
        )}
      </section>
    </>
  )
}
