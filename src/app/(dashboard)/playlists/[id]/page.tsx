import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/ui/page-header'
import { Card } from '@/components/ui/card'
import { PlatformBadge } from '@/components/ui/badge'
import { TrackTable } from '@/components/playlists/track-table'
import { SyncToggle } from '@/components/playlists/sync-toggle'
import type { Platform } from '@/types/database'
import styles from '@/components/playlists/playlists.module.css'

export const metadata: Metadata = {
  title: "Playlist — Rosso",
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function PlaylistDetailPage({ params }: PageProps) {
  const { id } = await params
  const user = await requireAuth()
  const supabase = await createClient()

  // Load playlist with tracks
  const { data: playlist } = await supabase
    .from('playlists')
    .select(`
      id, name, platform, track_count, cover_url, description, synced_at,
      playlist_tracks (
        position,
        tracks (
          id, title, artists, isrc, duration_ms, album
        )
      )
    `)
    .eq('id', id)
    .eq('user_id', user.id)
    .order('position', { referencedTable: 'playlist_tracks' })
    .single()

  if (!playlist) notFound()

  // Load sync rule for this playlist
  const { data: syncRuleRaw } = await supabase
    .from('sync_rules')
    .select('id, target_platforms, conflict_policy, enabled, last_synced_at')
    .eq('user_id', user.id)
    .eq('playlist_id', id)
    .single()

  // Load connected platforms
  const { data: connections } = await supabase
    .from('platform_connections')
    .select('platform')
    .eq('user_id', user.id)
    .eq('is_active', true)

  const connectedPlatforms = connections?.map((c) => c.platform) ?? []

  const trackRows = (playlist.playlist_tracks ?? []).map((pt) => ({
    position: pt.position,
    tracks: pt.tracks
      ? {
          id: (pt.tracks as { id: string }).id,
          title: (pt.tracks as { title: string }).title,
          artist_name: (pt.tracks as { artists: string[] }).artists,
          isrc: (pt.tracks as { isrc: string | null }).isrc,
          duration_ms: (pt.tracks as { duration_ms: number | null }).duration_ms,
          album: (pt.tracks as { album: string | null }).album,
        }
      : null,
  }))

  const syncRule = syncRuleRaw
    ? {
        id: syncRuleRaw.id,
        target_platforms: syncRuleRaw.target_platforms as string[],
        conflict_policy: syncRuleRaw.conflict_policy as 'source_wins' | 'union' | 'manual',
        enabled: syncRuleRaw.enabled,
        last_synced_at: syncRuleRaw.last_synced_at,
      }
    : null

  return (
    <>
      <PageHeader
        title={playlist.name}
        subtitle={`${playlist.track_count ?? 0} şarkı`}
      />

      {/* Platform + Meta */}
      <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
        <PlatformBadge platform={playlist.platform as Platform} />
        {playlist.synced_at && (
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
            Son güncelleme:{' '}
            {new Date(playlist.synced_at).toLocaleDateString('tr-TR')}
          </span>
        )}
      </div>

      {/* Sync toggle — plan §6.6 */}
      <section aria-label="Senkronizasyon" style={{ marginBottom: 'var(--space-8)' }}>
        <h2
          style={{
            fontSize: 'var(--text-sm)',
            fontWeight: 500,
            color: 'var(--color-text-secondary)',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            marginBottom: 'var(--space-3)',
          }}
        >
          Senkronizasyon
        </h2>
        <SyncToggle
          playlistId={id}
          playlistPlatform={playlist.platform}
          initialRule={syncRule}
          connectedPlatforms={connectedPlatforms}
        />
        {connectedPlatforms.length > 0 && (
          <p
            style={{
              fontSize: 'var(--text-xs)',
              color: 'var(--color-text-secondary)',
              marginTop: 'var(--space-2)',
            }}
          >
            Sıra korunmaz — şarkılar ekleme sırasıyla görünür.
          </p>
        )}
      </section>

      {/* Track list */}
      <section aria-label="Şarkılar">
        <h2
          style={{
            fontSize: 'var(--text-sm)',
            fontWeight: 500,
            color: 'var(--color-text-secondary)',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            marginBottom: 'var(--space-3)',
          }}
        >
          Şarkılar
        </h2>
        <Card>
          <TrackTable rows={trackRows} />
        </Card>
      </section>
    </>
  )
}
