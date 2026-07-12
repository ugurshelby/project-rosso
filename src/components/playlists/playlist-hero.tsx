import styles from './playlist-hero.module.css'

interface PlaylistHeroProps {
  playlistCount: number
  platformCount: number
  trackCount: number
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
    </header>
  )
}
