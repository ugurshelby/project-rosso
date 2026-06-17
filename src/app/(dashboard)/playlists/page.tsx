import { ListMusic } from 'lucide-react'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState } from '@/components/ui/empty-state'

// Faz 6'da doldurulacak: playlist grid/liste, /playlists/[id] detaya link.
export default function PlaylistsPage() {
  return (
    <>
      <PageHeader title="Playlist’ler" subtitle="Tüm platformlardaki listelerin" />
      <EmptyState
        icon={ListMusic}
        title="Henüz playlist yok"
        description="Export yükle ya da bir platform bağla; playlist’lerin burada toplansın."
        action={{ label: 'Platform bağla', href: '/settings' }}
      />
    </>
  )
}
