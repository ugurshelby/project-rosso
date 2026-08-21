import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { MarketingAtmosphere } from '@/components/marketing/MarketingAtmosphere'
import { destekEpostasi } from '@/lib/iletisim'
import styles from './help.module.css'
import { SssYapisalVeri } from '@/components/seo/structured-data'

export const metadata: Metadata = {
  title: 'Yardım',
  description:
    'Rosso hakkında sık sorulan sorular ve destek iletişimi.',
}

const FAQ: { q: string; a: string }[] = [
  {
    q: 'Recap ne zaman hazır olur?',
    a: 'Aylık recap ay tamamlandığında, yıllık recap ise Spotify dinleme geçmişini yükledikten sonra hazırlanır. Henüz görünmüyorsa birkaç gün bekle veya Veri sayfasından geçmişini kontrol et.',
  },
  {
    q: 'Rosso ne yapar?',
    a: 'Spotify dinleme geçmişinden recap, müzik kimliği ve çalma listeleri üretir; müzik zevkine göre eşleşme ve sosyal keşif sunar.',
  },
  {
    q: 'Spotify bağlantısını kaldırırsam verilerim silinir mi?',
    a: 'Hayır. Geçmiş dinleme verilerin korunur; yalnızca güncelleme durur. Yeniden bağlayınca kaldığın yerden devam eder.',
  },
  {
    q: 'Hesabımı nasıl silerim?',
    a: 'Giriş yaptıktan sonra Ayarlar → Tehlike Bölgesi’nden hesabını kalıcı olarak silebilirsin. Bu işlem tüm veriyi siler ve geri alınamaz.',
  },
  {
    q: 'Verilerimin bir kopyasını nasıl isterim?',
    a: 'Ayarlar › Verilerimi indir bölümünden JSON kopyanı doğrudan indirebilirsin.',
  },
]

export default function HelpPage() {
  /*
   * ⚠ Sabit adres YAZILMAZ. Burada `destek@rosso.app` duruyordu ve
   * `rosso.app` bize ait değil (bkz. `lib/iletisim.ts`) — kullanıcı
   * yabancı bir şirkete yazıyordu. Adres tanımsızsa e-posta bloğu hiç
   * gösterilmez; cevapsız kalacak bir adres, adres olmamasından kötüdür.
   */
  const supportEmail = destekEpostasi()

  return (
    <main className={`mkt-page ${styles.wrapper}`}>
      <MarketingAtmosphere />
      {/* Sorular aşağıdaki <dl> içinde GERÇEKTEN gösteriliyor — Google'ın
          kuralı bunu şart koşuyor, görünmeyeni işaretlemek ihlaldir. */}
      <SssYapisalVeri sorular={FAQ} />
      <Link href="/" className={styles.backLink}>
        <ArrowLeft size={16} aria-hidden />
        Ana sayfa
      </Link>

      <h1 className={styles.title}>Yardım</h1>
      <p className={styles.lead}>
        Sık sorulan sorular ve destek. Hesabınla ilgili işlemler için giriş
        yaptıktan sonra Ayarlar sayfasını kullan.
      </p>

      <section className={styles.section} aria-labelledby="faq-heading">
        <h2 id="faq-heading" className={styles.heading}>
          Sık sorulan sorular
        </h2>
        <dl className={styles.faqList}>
          {FAQ.map((item) => (
            <div key={item.q} className={styles.faqItem}>
              <dt className={styles.faqQ}>{item.q}</dt>
              <dd className={styles.faqA}>{item.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={styles.section} aria-labelledby="contact-heading">
        <h2 id="contact-heading" className={styles.heading}>
          İletişim
        </h2>
        {supportEmail ? (
          <p className={styles.body}>
            Sorun bulamadıysan veya yardıma ihtiyacın varsa bize yaz:{' '}
            <a href={`mailto:${supportEmail}`} className={styles.link}>
              {supportEmail}
            </a>
            .
          </p>
        ) : (
          <p className={styles.body}>
            Hesabınla ilgili işlemleri giriş yaptıktan sonra{' '}
            <Link href="/settings" className={styles.link}>
              Ayarlar
            </Link>{' '}
            sayfasından yapabilirsin. Verilerinin kopyası için{' '}
            <Link href="/settings/export" className={styles.link}>
              Verilerimi indir
            </Link>{' '}
            bölümünü kullan.
          </p>
        )}
      </section>
    </main>
  )
}
