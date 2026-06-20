import type { Metadata } from 'next'
import { Music } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { PlaylistCard } from '@/components/playlists/playlist-card'
import styles from '@/components/playlists/playlists.module.css'

export const metadata: Metadata = {
  title: "Playlist'ler — Rosso",
}

export default async function PlaylistsPage() {
  const user = await requireAuth()
  const supabase = await createClient()

  const { data: playlists } = await supabase
    .from('playlists')
    .select('id, name, platform, track_count, cover_url, synced_at')
    .eq('user_id', user.id)
    .order('name')

  const { data: connections } = await supabase
    .from('platform_connections')
    .select('platform')
    .eq('user_id', user.id)
    .eq('is_active', true)

  const list = playlists ?? []
  const totalTracks = list.reduce((sum, p) => sum + (p.track_count ?? 0), 0)
  const platformCount = new Set(list.map((p) => p.platform)).size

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
        (connections?.length ?? 0) === 0 ? (
          <EmptyState
            icon={Music}
            title="Platform bağla"
            description="Playlist'lerini burada görmek için en az bir platform bağlamalısın."
            action={{ label: 'Platform bağla', href: '/settings' }}
          />
        ) : (
          <EmptyState
            icon={Music}
            title="Henüz playlist yok"
            description="Export yükle veya platform kütüphanesini tara — playlist'lerin burada görünür."
            action={{ label: 'Export yükle', href: '/settings/export' }}
          />
        )
      ) : (
        <div className={styles.grid}>
          {list.map((p) => (
            <PlaylistCard key={p.id} playlist={p} />
          ))}
        </div>
      )}
    </>
  )
}
