import type { Metadata } from 'next'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { MigrateClient } from './migrate-client'
import { ArrowLeftRight } from 'lucide-react'

export const metadata: Metadata = {
  title: "Taşı — Rosso",
}

export default async function MigratePage() {
  const user = await requireAuth()
  const supabase = await createClient()

  const { data: playlists } = await supabase
    .from('playlists')
    .select('id, name, platform, track_count, cover_url, platform_id')
    .eq('user_id', user.id)
    .order('name')

  const { data: connections } = await supabase
    .from('platform_connections')
    .select('platform')
    .eq('user_id', user.id)
    .eq('is_active', true)

  const connectedCount = connections?.length ?? 0

  return (
    <>
      <PageHeader
        title="Taşı"
        subtitle="Playlist'lerini platformlar arası taşı"
      />

      {connectedCount < 2 ? (
        <EmptyState
          icon={ArrowLeftRight}
          title="En az iki platform gerekli"
          description="Playlist taşıyabilmek için en az iki platformu bağlamalısın."
          action={{ label: 'Platform bağla', href: '/settings' }}
        />
      ) : (
        <MigrateClient playlists={playlists ?? []} />
      )}
    </>
  )
}
