import { PageHeader } from '@/components/ui/page-header'
import { Card } from '@/components/ui/card'

// Faz 6'da doldurulacak: playlist meta + track tablosu + sync toggle
// ("Bu playlist'i tüm platformlarda senkronize et").
export default async function PlaylistDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return (
    <>
      <PageHeader title="Playlist" subtitle="Detay ve senkronizasyon" />
      <Card>
        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}>
          Bu playlist’in içeriği ve senkronizasyon ayarları Faz 6’da burada görünecek.
          <br />
          <span style={{ fontFamily: 'var(--font-geist-mono)' }}>id: {id}</span>
        </p>
      </Card>
    </>
  )
}
