import Link from 'next/link'
import { BarChart2 } from 'lucide-react'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState } from '@/components/ui/empty-state'

// Faz 4'te doldurulacak: period selector, hero stat, top 5, dinleme haritası.
// /taste buraya komşu link ile erişilir (sidebar'ı şişirmez).
export default function RecapPage() {
  return (
    <>
      <PageHeader title="Recap" subtitle="Ne kadar dinledin?" />
      <p style={{ marginBottom: 'var(--space-6)', fontSize: 'var(--text-sm)' }}>
        Müzikal kimliğini merak ediyorsan{' '}
        <Link href="/taste" style={{ color: 'var(--color-accent)' }}>
          Taste sayfana
        </Link>{' '}
        göz at.
      </p>
      <EmptyState
        icon={BarChart2}
        title="İstatistik için veri gerekiyor"
        description="Dinleme geçmişini yükledikten sonra haftalık, aylık ve yıllık recap’in burada görünecek."
        action={{ label: 'Export yükle', href: '/settings' }}
      />
    </>
  )
}
