import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { MarketingAtmosphere } from '@/components/marketing/MarketingAtmosphere'
import { gizlilikEpostasi } from '@/lib/iletisim'
import styles from './privacy.module.css'

export const metadata: Metadata = {
  title: 'Gizlilik ve Veri Politikası — Rosso',
  description:
    'Rosso hangi verileri işler, neden işler ve sen bunları nasıl kontrol edersin. KVKK/GDPR uyumlu veri politikası.',
}

const DATA_CATEGORIES: { name: string; purpose: string; retention: string }[] = [
  {
    name: 'Hesap bilgisi (e-posta, görünen ad)',
    purpose: 'Giriş, oturum yönetimi ve seninle iletişim.',
    retention: 'Hesap silinene kadar.',
  },
  {
    name: 'Platform bağlantı token’ları',
    purpose: 'Spotify kütüphane erişimi.',
    retention: 'Bağlantı kaldırılana veya hesap silinene kadar (şifrelenmiş).',
  },
  {
    name: 'Dinleme olayları (play_events)',
    purpose: 'Recap, istatistik ve müzik kimliği (Taste) üretimi.',
    retention: 'Hesap silinene kadar.',
  },
  {
    name: 'Spotify export ZIP dosyaları',
    purpose: 'Geçmiş dinleme verisini içe aktarmak.',
    retention: 'İşlendikten sonra silinebilir; en geç hesap silinince.',
  },
]

export default function PrivacyPage() {
  const gizlilikAdresi = gizlilikEpostasi()

  return (
    <main className={`mkt-page ${styles.wrapper}`}>
      <MarketingAtmosphere />
      <Link href="/" className={styles.backLink}>
        <ArrowLeft size={16} aria-hidden />
        Ana sayfa
      </Link>

      <h1 className={styles.title}>Gizlilik ve Veri Politikası</h1>
      <p className={styles.lead}>
        Rosso müzik geçmişini bir araya getirir. Bunu yaparken yalnızca işin
        gerektirdiği veriyi işleriz ve kontrolü sende bırakırız. Aşağıda ne
        topladığımızı, neden topladığımızı ve nasıl sileceğini bulacaksın.
      </p>

      <section className={styles.section}>
        <h2 className={styles.heading}>İşlenen veri kategorileri</h2>
        <div className={styles.tableScroll}>
          <table className={styles.table}>
          <thead>
            <tr>
              <th>Veri</th>
              <th>Amaç</th>
              <th>Saklama</th>
            </tr>
          </thead>
          <tbody>
            {DATA_CATEGORIES.map((row) => (
              <tr key={row.name}>
                <td>{row.name}</td>
                <td>{row.purpose}</td>
                <td>{row.retention}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>Toplamadığımız veriler</h2>
        <p className={styles.body}>
          IP adresini saklamayız. Spotify export’undaki <code>ip_addr</code>{' '}
          alanı işlenmez; hiçbir tabloya, log’a veya hata kaydına yazılmaz.
          Kimlik dosyası (<code>identity.json</code>) yalnızca içe aktarma
          sırasında işlenir ve ardından silinir.
        </p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>Haklarına dair</h2>
        <p className={styles.body}>
          KVKK ve GDPR kapsamında verilerine erişme, düzeltme ve silme hakkın
          var. Hesabını ve ona bağlı tüm veriyi{' '}
          <Link href="/settings" className={styles.link}>
            Ayarlar → Hesap
          </Link>{' '}
          bölümünden kalıcı olarak silebilirsin. Silme işlemi geri alınamaz:
          dinleme olayların, playlist’lerin, platform bağlantıların ve yüklediğin
          dosyalar dahil her şey kaldırılır.
        </p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>İletişim</h2>
        {/*
          ⚠ Sabit `privacy@rosso.app` YAZILMAZ — `rosso.app` bize ait
          değil (bkz. `lib/iletisim.ts`). KVKK başvurusunu yabancı bir
          şirkete yönlendirmek yalnız kırık değil, yasal olarak da yanlış.
          Adres tanımsızsa kullanıcıyı ÇALIŞAN bir yola gönderiyoruz:
          verilerin indirilmesi zaten uygulama içinden yapılabiliyor.
        */}
        {gizlilikAdresi ? (
          <p className={styles.body}>
            Veri taleplerin veya soruların için bize ulaş:{' '}
            <a href={`mailto:${gizlilikAdresi}`} className={styles.link}>
              {gizlilikAdresi}
            </a>
            .
          </p>
        ) : (
          <p className={styles.body}>
            Verilerinin bir kopyasını{' '}
            <Link href="/settings/export" className={styles.link}>
              Ayarlar &rsaquo; Verilerimi indir
            </Link>{' '}
            bölümünden doğrudan indirebilirsin. Hesabını silmek istersen{' '}
            <Link href="/settings" className={styles.link}>
              Ayarlar
            </Link>{' '}
            sayfasındaki hesap bölümünü kullan.
          </p>
        )}
      </section>
    </main>
  )
}
