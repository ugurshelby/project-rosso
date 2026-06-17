import { Fingerprint } from 'lucide-react'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState } from '@/components/ui/empty-state'

// Faz 4.5/4.6'da doldurulacak: chronotype, tür haritası (artist-bazlı),
// sadık sanatçılar, dönemsel değişim. Recap'ten ayrı: "müzikal olarak kimsin".
export default function TastePage() {
  return (
    <>
      <PageHeader title="Müzikal Kimlik" subtitle="Müzikal olarak kimsin?" />
      <EmptyState
        icon={Fingerprint}
        title="Kimliğin henüz çiziliyor"
        description="Yeterli dinleme geçmişi olunca örüntülerin, sadık sanatçıların ve dönemsel değişimin burada belirir."
        action={{ label: 'Export yükle', href: '/settings' }}
      />
    </>
  )
}
