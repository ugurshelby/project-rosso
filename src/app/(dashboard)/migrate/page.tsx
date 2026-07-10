import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/ui/page-header'
import { MigrateClient } from '@/components/playlists/migrate-client'
import styles from '@/components/migrate/migrate.module.css'

export const metadata: Metadata = {
  title: 'Çalma listesi taşı — Rosso',
}

export default async function MigratePage() {
  const user = await requireAuth()
  const supabase = await createClient()

  const [{ data: playlists }, { data: connections }] = await Promise.all([
    supabase
      .from('playlists')
      .select('id, name, platform, track_count, cover_url')
      .eq('user_id', user.id)
      .order('name'),
    supabase
      .from('platform_connections')
      .select('platform')
      .eq('user_id', user.id)
      .eq('is_active', true),
  ])

  const list = playlists ?? []
  const connectedCount = new Set((connections ?? []).map((c) => c.platform)).size
  const canMigrate = connectedCount >= 2

  return (
    <div className={styles.pageWrap}>
      <Link href="/playlists" className={styles.backLink}>
        <ArrowLeft size={15} aria-hidden />
        Playlist&apos;ler
      </Link>

      <PageHeader
        title="Playlist Taşı"
        subtitle="Playlist'lerini bir platformdan diğerine taşı"
      />

      {canMigrate ? (
        <MigrateClient
          playlists={list.map((p) => ({
            id: p.id,
            name: p.name,
            platform: p.platform,
            track_count: p.track_count,
            cover_url: p.cover_url,
          }))}
        />
      ) : (
        <div className={styles.emptyPlaylists}>
          <p style={{ marginBottom: 'var(--space-4)' }}>
            Playlist taşıyabilmek için en az iki platformu bağlamalısın.
          </p>
          <Link href="/data" className={styles.migrateEmptyLink}>
            Platform bağla →
          </Link>
        </div>
      )}
    </div>
  )
}
