import {
  ExternalLink,
  Check,
  Clock,
  Mail,
  UploadCloud,
  Lock,
  Radio,
} from 'lucide-react'
import styles from './spotify-zip-guide.module.css'

export const SPOTIFY_PRIVACY_URL = 'https://www.spotify.com/account/privacy/'

export function SpotifyZipGuide() {
  return (
    <div className={styles.container}>
      <div className={styles.windowCard}>
        {/* Pencere Üst Çubuğu */}
        <div className={styles.windowHeader}>
          <div className={styles.windowMeta}>
            <span className={styles.spotifyBrandIcon} aria-hidden>
              <Radio size={16} />
            </span>
            <div className={styles.windowTitle}>
              <span>Spotify Hesap Gizliliği</span>
              <span className={styles.windowBreadcrumb}>/ Verilerini İndirin</span>
            </div>
          </div>

          <a
            href={SPOTIFY_PRIVACY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.externalLinkBtn}
          >
            <span>Spotify Gizlilik Sayfası</span>
            <ExternalLink size={12} aria-hidden />
          </a>
        </div>

        {/* Gövde */}
        <div className={styles.windowBody}>
          <div className={styles.introSection}>
            <h3 className={styles.introTitle}>Tüm Geçmiş Dinleme Verilerini İndirme</h3>
            <p className={styles.introDesc}>
              Spotify Hesabınızın Gizlilik sayfasında yer alan 3 veri paketinden tam
              analiz için doğru paketi seçmeniz gerekir:
            </p>
          </div>

          {/* 3 Veri Paketi Mockup'ı */}
          <div className={styles.packagesGrid}>
            {/* Paket 1: Hesap verileri */}
            <div className={styles.packageCard}>
              <div className={styles.packageHeader}>
                <div className={styles.packageRadioIcon} aria-hidden />
                <div className={styles.packageTitleGroup}>
                  <span className={styles.packageTitle}>Hesap Verileri</span>
                </div>
              </div>
              <p className={styles.packageDesc}>
                Çalma listeleri, kayıtlı müzikler, arama geçmişi ve yalnız son 1 yıllık temel
                akış özeti.
              </p>
              <div className={styles.packageScope}>
                <span>Yalnızca son 1 yıl · Geçmiş Recap için yetersiz</span>
              </div>
            </div>

            {/* Paket 2: Ayrıntılı çevrimiçi dinleme geçmişi (ROSSO İÇİN SEÇİLEN) */}
            <div className={`${styles.packageCard} ${styles.packageCardActive}`}>
              <div className={styles.packageHeader}>
                <div
                  className={`${styles.packageRadioIcon} ${styles.packageRadioIconActive}`}
                  aria-hidden
                >
                  <Check size={12} strokeWidth={3} />
                </div>
                <div className={styles.packageTitleGroup}>
                  <span className={styles.packageTitle}>
                    Ayrıntılı Çevrimiçi Dinleme Geçmişi
                  </span>
                  <span className={styles.packageTag}>★ Rosso İçin Bu Paketi İsteyin</span>
                </div>
              </div>
              <p className={styles.packageDesc}>
                Hesabın açıldığı ilk günden bugüne kadar dinlenen parçalar, sanatçılar, dinleme
                tarihleri ve milisaniye süreleri.
              </p>
              <div className={styles.packageScope} style={{ color: '#1ed760' }}>
                <span>Ömür boyu tüm dinlemeler · Tam analitik ve Journey için gerekli</span>
              </div>
            </div>

            {/* Paket 3: Teknik günlük verileri */}
            <div className={styles.packageCard}>
              <div className={styles.packageHeader}>
                <div className={styles.packageRadioIcon} aria-hidden />
                <div className={styles.packageTitleGroup}>
                  <span className={styles.packageTitle}>Teknik Günlük Verileri</span>
                </div>
              </div>
              <p className={styles.packageDesc}>
                Sistem hata logları, komut dökümleri ve teknik donanım etkileşimleri.
              </p>
              <div className={styles.packageScope}>
                <span>Teknik hata ayıklama · Rosso için gerekmez</span>
              </div>
            </div>
          </div>

          {/* Dürüst Süre ve Beklenti Kılavuzu (Plan §5.3) */}
          <div className={styles.expectationsGrid}>
            <div className={styles.expectationCard}>
              <div className={styles.expectationHeader}>
                <Clock size={15} className={styles.expectationIcon} aria-hidden />
                <span>Hazırlık Süresi</span>
              </div>
              <p className={styles.expectationText}>
                Spotify net bir gün sayısı vermez. Hesap boyutuna bağlı olarak dosyanın
                hazırlanması genellikle birkaç gün ile 30 gün arasında sürer.
              </p>
            </div>

            <div className={styles.expectationCard}>
              <div className={styles.expectationHeader}>
                <Lock size={15} className={styles.expectationIcon} aria-hidden />
                <span>API Takibi Yoktur</span>
              </div>
              <p className={styles.expectationText}>
                Bu süreç Spotify’ın kendi iç güvenlik doğrulamasını gerektirir. Spotify’ın
                dışarıya açık bir takip ucu olmadığı için Rosso süreci otomatik izleyemez.
              </p>
            </div>

            <div className={styles.expectationCard}>
              <div className={styles.expectationHeader}>
                <Mail size={15} className={styles.expectationIcon} aria-hidden />
                <span>E-posta Bildirimi</span>
              </div>
              <p className={styles.expectationText}>
                Veri paketiniz hazırlandığında Spotify, hesabınızda kayıtlı e-posta adresinize
                tek kullanımlık indirme bağlantısını gönderir.
              </p>
            </div>

            <div className={styles.expectationCard}>
              <div className={styles.expectationHeader}>
                <UploadCloud size={15} className={styles.expectationIcon} aria-hidden />
                <span>Rosso’ya Yükleme</span>
              </div>
              <p className={styles.expectationText}>
                Gelen e-postadaki linkten ZIP dosyasını bilgisayarınıza indirdikten sonra, hemen
                yukarıdaki yükleme alanına sürükleyip bırakmanız yeterlidir.
              </p>
            </div>
          </div>

          {/* Alt Aksiyon Çubuğu */}
          <div className={styles.actionFooter}>
            <p className={styles.actionNote}>
              İpucu: Veri talebini bir kez ilettikten sonra Spotify arka planda hazırlığa başlar;
              bu süre boyunca Rosso’yu canlı bağlantı veya mevcut dinlemelerinizle kullanmaya
              devam edebilirsiniz.
            </p>

            <a
              href={SPOTIFY_PRIVACY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.privacyCtaBtn}
            >
              <span>Spotify Gizlilik Sayfasına Git</span>
              <ExternalLink size={13} aria-hidden />
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
