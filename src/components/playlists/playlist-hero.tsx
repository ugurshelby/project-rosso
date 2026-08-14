import Link from 'next/link'
import { Plus, Sparkle } from 'lucide-react'
import styles from './playlist-hero.module.css'

interface PlaylistHeroProps {
  playlistCount: number
  /**
   * ⚠ Artık GÖSTERİLMİYOR (2026-08-13). Rosso saf Spotify olduğu için
   * "1 Platform" rozeti hiçbir bilgi taşımıyordu; hero özeti "N liste ·
   * N şarkı"ya indi. Prop imzada kalıyor — çağıran sayfayı bozmamak ve
   * çok platform geri gelirse yeniden bağlayabilmek için.
   */
  platformCount?: number
  trackCount: number
  /** Aksiyon şeridi — yalnız bağlı platform varsa anlamlı. */
  showActions?: boolean
  /** Aylık otomatik playlist kuralı açık mı? (butonda nokta göstergesi) */
  autoPlaylistEnabled?: boolean
  /**
   * Kütüphaneden seçilmiş kapak URL'leri — hero'nun arka plan dokusu.
   * 2026-08-13: hero artık kütüphanenin KENDİSİNDEN doğuyor (aşağıdaki
   * açıklama). Boş dizi güvenli: doku hiç render edilmez.
   */
  coverUrls?: string[]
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
  trackCount,
  showActions = false,
  autoPlaylistEnabled = false,
  coverUrls = [],
}: PlaylistHeroProps) {
  /*
   * ── Sayılar tek cümleye indi (2026-08-13) ──────────────────────────────
   *
   * Önceki hâlde sağda üç ayrı istatistik bloğu vardı: `114 Playlist ·
   * 1 Platform · 5.731 Şarkı`. Canlı karede görüldü: başlıktan kopuk,
   * dashboard'dan alınmış bir widget gibi duruyor ve "1 Platform"
   * hiçbir şey söylemiyor (tek platform zaten Spotify).
   *
   * Apple/Spotify kütüphane başlıklarında sayı bir ROZET değil, başlığın
   * altındaki sakin bir alt satırdır. Bilgi aynı, gürültü yok.
   */
  const ozet = playlistCount > 0
    ? `${playlistCount.toLocaleString('tr-TR')} liste · ${trackCount.toLocaleString('tr-TR')} şarkı`
    : 'Tüm platformlardaki kütüphanen'

  /*
   * Hero dokusu: kütüphanenin kendi kapakları.
   *
   * Efendim: *"hero section ve liste formatı bana spotify gibi
   * gelmeli... daha sinematik ve estetik."*
   *
   * Spotify/Apple Music'te kütüphane başlığı boş bir zemin üstünde
   * durmaz — içeriğin kendisi arka planı boyar. Burada ilk 5 kapak
   * bulanık bir doku olarak hero'nun arkasına yerleşiyor: sayfa her
   * kullanıcıda FARKLI görünüyor, çünkü kütüphane farklı.
   *
   * 5 seçildi: daha azı desen oluşturmuyor, daha fazlası lapa oluyor.
   */
  const doku = coverUrls.filter(Boolean).slice(0, 5)

  return (
    <header className={styles.hero}>
      {doku.length > 0 && (
        <div className={styles.heroDoku} aria-hidden>
          {doku.map((url, i) => (
            <span
              key={`${url}-${i}`}
              className={styles.heroDokuTile}
              style={{ backgroundImage: `url(${url})` }}
            />
          ))}
        </div>
      )}

      <div className={styles.headRow}>
        <div className={styles.titleBlock}>
          <h1 className={styles.title}>Playlist&apos;ler</h1>
          <p className={styles.subtitle}>{ozet}</p>
        </div>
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

          {/*
            ⚠ "Liked" kartı KALDIRILDI (2026-08-13).

            Canlı karede görüldü: "Liked" hem burada bir kart, hem hemen
            altında tam genişlikte "Beğenilen Şarkılar · 2.686 şarkı"
            satırı olarak İKİ KEZ duruyordu. Alttaki satır daha bilgili
            (şarkı sayısı + açıklama taşıyor), dolayısıyla kart gereksiz
            tekrardı.

            Bir şey iki kez söylenmez — sessiz lüksün ilk kuralı.
          */}
        </div>
      )}
    </header>
  )
}
