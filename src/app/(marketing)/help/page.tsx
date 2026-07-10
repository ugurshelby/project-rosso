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
    q: 'Recap ne zaman hazır olur?',
    a: 'Aylık recap ay tamamlandığında, yıllık recap ise Spotify dinleme geçmişini yükledikten sonra hazırlanır. Henüz görünmüyorsa birkaç gün bekle veya Veri sayfasından geçmişini kontrol et.',
  },
  {
    q: 'Rosso ne yapar?',
    a: 'Spotify, Apple Music ve YouTube Music dinleme geçmişini bir araya getirir; recap, müzik kimliği ve playlist taşıma gibi özellikler sunar.',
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

/** stats.fm tarzı platform dürüstlük matrisi — kullanıcı neyin nerede çalıştığını bilir. */
const PLATFORM_MATRIX: {
  feature: string
  spotify: string
  apple: string
  yt: string
}[] = [
  {
    feature: 'Bağlantı ile senkron',
    spotify: 'Evet',
    apple: 'Evet',
    yt: 'Evet',
  },
  {
    feature: 'Tam dinleme geçmişi (dosya yükleme)',
    spotify: 'Evet — ZIP',
    apple: 'Planlı',
    yt: 'Planlı',
  },
  {
    feature: 'Recap ve dinleme profili',
    spotify: 'Evet',
    apple: 'Kısmi',
    yt: 'Kısmi',
  },
  {
    feature: 'Playlist taşıma',
    spotify: 'Evet',
    apple: 'Evet',
    yt: 'Evet',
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

      <section className={styles.section} aria-labelledby="platform-matrix-heading">
        <h2 id="platform-matrix-heading" className={styles.heading}>
          Platform özellikleri
        </h2>
        <p className={styles.body}>
          Her platformun Rosso&apos;da neleri desteklediğini özetler. Ayrıntılı bağlantı
          adımları için Ayarlar → Platformlar sayfasına bak.
        </p>
        <div className={styles.matrixWrap}>
          <table className={styles.matrixTable}>
            <thead>
              <tr>
                <th scope="col">Özellik</th>
                <th scope="col">Spotify</th>
                <th scope="col">Apple Music</th>
                <th scope="col">YouTube Music</th>
              </tr>
            </thead>
            <tbody>
              {PLATFORM_MATRIX.map((row) => (
                <tr key={row.feature}>
                  <td>{row.feature}</td>
                  <td>{row.spotify}</td>
                  <td>{row.apple}</td>
                  <td>{row.yt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
