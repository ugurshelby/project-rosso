import { Sparkles } from 'lucide-react'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState } from '@/components/ui/empty-state'

// Faz 7'de doldurulacak: Monthly Top 50 kuralı + sync kuralları yönetimi.
export default function AutomationsPage() {
  return (
    <>
      <PageHeader title="Otomasyonlar" subtitle="Aylık playlist ve senkronizasyon" />
      <EmptyState
        icon={Sparkles}
        title="Otomasyonlar yakında"
        description="Her ay otomatik “Top 50” listesi ve playlist senkronizasyonu kuralları burada yönetilecek."
      />
    </>
  )
}
