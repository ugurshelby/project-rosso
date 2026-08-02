import Link from 'next/link'
import { Plus, Zap } from 'lucide-react'
import styles from './playlist-hero.module.css'

interface PlaylistHeroProps {
  playlistCount: number
  platformCount: number
  trackCount: number
  /** Aksiyon şeridi — yalnız bağlı platform varsa anlamlı. */
  showActions?: boolean
  /** Aylık otomatik playlist kuralı açık mı? (butonda nokta göstergesi) */
  autoPlaylistEnabled?: boolean
}

/**
 * Playlist sayfası hero'su — "Sakin Dev" (FAZ UI-4, 2026-07-12).
 *
 * Ortak `PageHeader`'ı DEĞİŞTİRMİYORUZ: o bileşen tüm sayfalarda kullanılıyor,
 * büyütmek hepsini bozardı. Bu hero yalnızca playlist sayfasına ait.
 *
 * Yerleşim (Efendim'in kararı):
 *   masaüstü → sayılar başlığın SAĞINDA, taban çizgileri hizalı
 *   mobil    → sayılar başlığın ALTINDA
 *
 * Araç çubuğu ve ızgara bu bileşenin DIŞINDA kalır — konumları ve boyutları
 * değişmez (Efendim'in net şartı: sayfa açılışında ilk playlist'ler görünmeli).
 */
export function PlaylistHero({
  playlistCount,
  platformCount,
  trackCount,
  showActions = false,
  autoPlaylistEnabled = false,
}: PlaylistHeroProps) {
  const stats: Array<{ value: string; label: string }> = [
    { value: playlistCount.toLocaleString('tr-TR'), label: 'Playlist' },
    { value: platformCount.toLocaleString('tr-TR'), label: 'Platform' },
    { value: trackCount.toLocaleString('tr-TR'), label: 'Şarkı' },
  ]

  return (
    <header className={styles.hero}>
      <div className={styles.headRow}>
        <div className={styles.titleBlock}>
          <h1 className={styles.title}>Playlist&apos;ler</h1>
          <p className={styles.subtitle}>Tüm platformlardaki kütüphanene</p>
        </div>

        {playlistCount > 0 && (
          <dl className={styles.stats}>
            {stats.map((s) => (
              <div key={s.label} className={styles.stat}>
                <dt className={styles.statLabel}>{s.label}</dt>
                <dd className={styles.statValue}>{s.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      {/* G-FAZ 0 (2026-08-02): araçlar iki büyük kart halinde ayrı bölümdeydi
          ve kütüphaneyi ~209px aşağı itiyordu. Artık hero'da kompakt
          yönlendirme — panel açılmaz, otomasyonlar sayfasına gider. */}
      {showActions && (
        <div className={styles.actions}>
          <Link href="/settings/automations#create" className={styles.action}>
            <Plus size={15} strokeWidth={1.75} aria-hidden />
            Playlist oluştur
          </Link>
          <Link href="/settings/automations" className={styles.action}>
            <Zap size={15} strokeWidth={1.75} aria-hidden />
            Otomasyonlar
            {autoPlaylistEnabled && (
              <span className={styles.actionDot} aria-label="açık" title="Aylık top playlist açık" />
            )}
          </Link>
        </div>
      )}
    </header>
  )
}
