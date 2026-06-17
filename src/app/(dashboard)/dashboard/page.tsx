import { Upload } from 'lucide-react'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState } from '@/components/ui/empty-state'

// Faz 3/4'te doldurulacak: stat row, son dinlenenler, hızlı aksiyonlar.
export default function DashboardPage() {
  return (
    <>
      <PageHeader title="Ana Sayfa" subtitle="Müzik arşivine genel bakış" />
      <EmptyState
        icon={Upload}
        title="Henüz veri yok"
        description="Spotify dinleme geçmişini yükle; istatistiklerin ve recap’in burada belirsin."
        action={{ label: 'Export yükle', href: '/settings' }}
      />
    </>
  )
}
