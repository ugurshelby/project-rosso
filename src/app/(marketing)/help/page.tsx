import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import styles from './help.module.css'

export const metadata: Metadata = {
  title: 'Yardım — Rosso',
  description:
    'Rosso hakkında sık sorulan sorular ve destek iletişimi.',
}

const FAQ: { q: string; a: string }[] = [
  {
    q: 'Rosso ne yapar?',
    a: 'Spotify, Apple Music ve YouTube Music dinleme geçmişini bir araya getirir; recap, taste (müzik kimliği) ve playlist taşıma gibi özellikler sunar.',
  },
  {
    q: 'Platform bağlantısını kaldırırsam verilerim silinir mi?',
    a: 'Hayır. Geçmiş dinleme verilerin korunur; yalnızca o platformdan güncelleme durur. Bağlantıyı kaldırdığında o platforma bağlı özellikler kilitlenir; yeniden bağlayınca açılır.',
  },
  {
    q: 'Apple Music “yeniden giriş gerekli” diyor — ne yapmalıyım?',
    a: 'Ayarlar’daki platform bağlantılarından “Yeniden giriş” ile Apple hesabını yeniden yetkilendir. Bağlantıyı tamamen kaldırmak istersen “Bağlantıyı kaldır”ı kullan; geçmişin silinmez.',
  },
  {
    q: 'Hesabımı nasıl silerim?',
    a: 'Giriş yaptıktan sonra Ayarlar → Tehlike Bölgesi’nden hesabını kalıcı olarak silebilirsin. Bu işlem tüm veriyi siler ve geri alınamaz.',
  },
  {
    q: 'Verilerimin bir kopyasını nasıl isterim?',
    a: 'Ayarlar’daki “Verilerimi talep et” bağlantısından veya destek e-postası üzerinden talep edebilirsin.',
  },
]

export default function HelpPage() {
  // TODO: gerçek destek e-postası
  const supportEmail = 'destek@rosso.app'

  return (
    <main className={styles.wrapper}>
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
        <p className={styles.body}>
          Sorun bulamadıysan veya yardıma ihtiyacın varsa bize yaz:{' '}
          <a href={`mailto:${supportEmail}`} className={styles.link}>
            {supportEmail}
          </a>
          .
        </p>
      </section>
    </main>
  )
}
