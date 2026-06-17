import { ArrowLeftRight } from 'lucide-react'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState } from '@/components/ui/empty-state'

// Faz 6'da doldurulacak: source→target picker, playlist listesi, sonuç raporu.
export default function MigratePage() {
  return (
    <>
      <PageHeader title="Taşı" subtitle="Playlist’lerini platformlar arası taşı" />
      <EmptyState
        icon={ArrowLeftRight}
        title="Taşımak için platform bağla"
        description="En az iki platform bağladığında, playlist’lerini birinden diğerine taşıyabilirsin."
        action={{ label: 'Platform bağla', href: '/settings' }}
      />
    </>
  )
}
