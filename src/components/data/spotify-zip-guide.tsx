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
              Spotify Hesabınızın Gizlilik sayfasındaki 3 veri paketinin üçünü de isteyin:
              ayrıntılı dinleme geçmişi zorunludur, diğer ikisi analizi zenginleştirir.
            </p>
          </div>

          {/* 3 Veri Paketi Mockup'ı */}
          <div className={styles.packagesGrid}>
            {/* Paket 1: Hesap verileri (önerilir) */}
            <div className={`${styles.packageCard} ${styles.packageCardRecommended}`}>
              <div className={styles.packageHeader}>
                <div
                  className={`${styles.packageRadioIcon} ${styles.packageRadioIconRecommended}`}
                  aria-hidden
                >
                  <Check size={12} strokeWidth={3} />
                </div>
                <div className={styles.packageTitleGroup}>
                  <span className={styles.packageTitle}>Hesap Verileri</span>
                  <span className={`${styles.packageTag} ${styles.packageTagSoft}`}>
                    Önerilir
                  </span>
                </div>
              </div>
              <p className={styles.packageDesc}>
                Beğenilen şarkılar, çalma listeleri ve eklenme tarihleri, kitaplığındaki albüm ve
                sanatçılar, Spotify’ın senin hakkındaki çıkarımları ve Wrapped özeti.
              </p>
              <div className={styles.packageScope}>
                <span>Beğeniler, çalma listesi zaman çizelgesi ve profil sinyalleri</span>
              </div>
            </div>

            {/* Paket 2: Ayrıntılı çevrimiçi dinleme geçmişi (zorunlu) */}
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
                  <span className={styles.packageTag}>★ Zorunlu</span>
                </div>
              </div>
              <p className={styles.packageDesc}>
                Hesabın açıldığı ilk günden bugüne kadar dinlenen parçalar, sanatçılar, dinleme
                tarihleri ve milisaniye süreleri.
              </p>
              <div className={styles.packageScope} style={{ color: '#1ed760' }}>
                <span>Ömür boyu tüm dinlemeler · Analiz, Recap ve Journey’nin temeli</span>
              </div>
            </div>

            {/* Paket 3: Teknik günlük verileri (önerilir) */}
            <div className={`${styles.packageCard} ${styles.packageCardRecommended}`}>
              <div className={styles.packageHeader}>
                <div
                  className={`${styles.packageRadioIcon} ${styles.packageRadioIconRecommended}`}
                  aria-hidden
                >
                  <Check size={12} strokeWidth={3} />
                </div>
                <div className={styles.packageTitleGroup}>
                  <span className={styles.packageTitle}>Teknik Günlük Verileri</span>
                  <span className={`${styles.packageTag} ${styles.packageTagSoft}`}>
                    Önerilir
                  </span>
                </div>
              </div>
              <p className={styles.packageDesc}>
                Koleksiyona ekleme ve çıkarma, çalma listesine ekleme, daylist ve On Repeat
                geçmişi gibi uygulama içi etkileşim kayıtları.
              </p>
              <div className={styles.packageScope}>
                <span>Beğeni/çıkarma zaman çizelgesi ve daylist geçmişi</span>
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
                Paketler ayrı e-postalarla, farklı günlerde gelebilir. Her ZIP’i indirdikçe
                aşağıdaki yükleme alanına sürükleyip bırakmanız yeterlidir.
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
