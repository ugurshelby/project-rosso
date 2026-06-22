import { PageHeader } from '@/components/ui/page-header'
import { requireAuth } from '@/lib/auth'
import { SpotifyExport } from '../spotify-export'

export default async function ExportPage() {
  await requireAuth()

  return (
    <>
      <PageHeader
        title="Veri İçe Aktarma"
        subtitle="Spotify dinleme geçmişini ZIP dosyası olarak yükle"
      />
      <SpotifyExport />
    </>
  )
}
