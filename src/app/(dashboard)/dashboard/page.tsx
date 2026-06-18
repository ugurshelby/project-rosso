import { Upload } from 'lucide-react'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { ProfileAvatar } from '@/components/design/profile-avatar'
import { requireAuth } from '@/lib/auth'

export default async function DashboardPage() {
  const user = await requireAuth()

  const email = user.email ?? ''
  const namePart = email.split('@')[0] ?? ''
  const displayName = user.user_metadata?.display_name as string | undefined
  const initials = (displayName ?? namePart).slice(0, 2).toUpperCase()

  return (
    <>
      <PageHeader title="Ana Sayfa" subtitle="Müzik arşivine genel bakış" />

      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 'var(--space-8)' }}>
        <ProfileAvatar
          initials={initials}
          handle={'@' + namePart}
          name={displayName ?? namePart}
          bio="Müzik arşivini Rosso ile yönet"
          stats={[
            { value: '0', label: 'Playlist' },
            { value: '0', label: 'Dinleme' },
            { value: '0', label: 'Platform' },
          ]}
        />
      </div>

      <EmptyState
        icon={Upload}
        title="Henüz veri yok"
        description="Spotify dinleme geçmişini yükle; istatistiklerin ve recap'in burada belirsin."
        action={{ label: 'Export yükle', href: '/settings/export' }}
      />
    </>
  )
}
