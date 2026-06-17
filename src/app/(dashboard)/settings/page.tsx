import Link from 'next/link'
import { PageHeader } from '@/components/ui/page-header'
import { Card } from '@/components/ui/card'

// Faz 5/7'de doldurulacak: Platforms / Export / Account / Privacy bölümleri.
// /settings/automations ayrı rota (Faz 7).
const SECTIONS = [
  { title: 'Platformlar', desc: 'Spotify, Apple Music, YouTube Music bağlantıları' },
  { title: 'Export', desc: 'Spotify dinleme geçmişi ZIP yükleme' },
  { title: 'Hesap', desc: 'Profil, şifre, hesabı sil' },
  { title: 'Gizlilik', desc: 'Gizli dinlemeler, veri politikası' },
]

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Ayarlar" subtitle="Hesap ve platform tercihleri" />
      <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
        {SECTIONS.map((s) => (
          <Card key={s.title}>
            <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 600 }}>{s.title}</h2>
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', marginTop: 'var(--space-1)' }}>
              {s.desc}
            </p>
          </Card>
        ))}
        <Card interactive>
          <Link href="/settings/automations" style={{ textDecoration: 'none', color: 'inherit' }}>
            <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 600 }}>Otomasyonlar →</h2>
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', marginTop: 'var(--space-1)' }}>
              Aylık Top 50 ve senkronizasyon kuralları
            </p>
          </Link>
        </Card>
      </div>
    </>
  )
}
