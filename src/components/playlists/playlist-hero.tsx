import Link from 'next/link'
import { Heart, Plus, Sparkle } from 'lucide-react'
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

      {/* ── ÜÇ KART: Create · Mood · Liked (Efendim kararı, 2026-08-07) ──
          Önceki hâlde "Playlist oluştur" ve "Otomasyonlar" AYNI sayfaya
          gidiyordu (yalnız `#create` çapası farklıydı) — iki kart gereksizdi.
          Artık tek `Create` kartı; yanına `Mood` ve `Liked` geldi.

          Üçünün YAPISI aynı, `Mood` yalnız RENK ve efektte ayrışır
          (§4.1 Von Restorff: aynı yapı, farklı renk → göz oraya gider). */}
      {showActions && (
        <div className={styles.heroCards}>
          <Link href="/playlists/create" className={styles.heroCard}>
            <span className={styles.heroCardIcon}>
              <Plus size={18} strokeWidth={1.75} aria-hidden />
            </span>
            <span className={styles.heroCardTitle}>Create</span>
            <span className={styles.heroCardDesc}>Playlist oluştur · otomasyonlar</span>
            {autoPlaylistEnabled && (
              <span className={styles.actionDot} role="img" aria-label="açık" title="Aylık top playlist açık" />
            )}
          </Link>

          <Link href="/playlists/mood" className={`${styles.heroCard} ${styles.heroCardMood}`}>
            <span className={styles.heroCardIcon}>
              <Sparkle size={18} strokeWidth={1.75} aria-hidden />
            </span>
            <span className={styles.heroCardTitle}>Mood</span>
            <span className={styles.heroCardDesc}>Gününün farklı sen&apos;leri</span>
          </Link>

          <Link href="/playlists/liked" className={styles.heroCard}>
            <span className={styles.heroCardIcon}>
              <Heart size={18} strokeWidth={1.75} aria-hidden />
            </span>
            <span className={styles.heroCardTitle}>Liked</span>
            <span className={styles.heroCardDesc}>Beğendiğin şarkılar</span>
          </Link>
        </div>
      )}
    </header>
  )
}
