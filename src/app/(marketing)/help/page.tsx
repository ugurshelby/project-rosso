import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { MarketingAtmosphere } from '@/components/marketing/MarketingAtmosphere'
import { destekEpostasi } from '@/lib/iletisim'
import styles from './help.module.css'
import { SssYapisalVeri } from '@/components/seo/structured-data'

export const metadata: Metadata = {
  title: 'Help',
  description:
    'Frequently asked questions about Rosso and how to reach support.',
  alternates: { canonical: '/help' },
}

const FAQ: { q: string; a: string }[] = [
  {
    q: 'When is Recap ready?',
    a: 'Monthly recaps appear when the month ends; yearly recaps after you upload your Spotify listening history. If it isn’t visible yet, wait a few days or check your history on the Data page.',
  },
  {
    q: 'What does Rosso do?',
    a: 'It turns your Spotify listening history into recaps, a musical identity, and playlists; it also offers matching and social discovery based on taste.',
  },
  {
    q: 'If I disconnect Spotify, is my data deleted?',
    a: 'No. Past listening data stays; only updates stop. Reconnect and you continue from where you left off.',
  },
  {
    q: 'How do I delete my account?',
    a: 'After you sign in, go to Settings → Danger zone to delete your account permanently. This removes all data and cannot be undone.',
  },
  {
    q: 'How do I request a copy of my data?',
    a: 'Download a JSON copy from Settings › Download my data.',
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
        Home
      </Link>

      <h1 className={styles.title}>Help</h1>
      <p className={styles.lead}>
        Frequently asked questions and support. For account actions, sign in
        and use Settings.
      </p>

      <section className={styles.section} aria-labelledby="faq-heading">
        <h2 id="faq-heading" className={styles.heading}>
          Frequently asked questions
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
          Contact
        </h2>
        {supportEmail ? (
          <p className={styles.body}>
            Didn’t find an answer, or need help? Write to us:{' '}
            <a href={`mailto:${supportEmail}`} className={styles.link}>
              {supportEmail}
            </a>
            .
          </p>
        ) : (
          <p className={styles.body}>
            After you sign in, you can manage account actions from{' '}
            <Link href="/settings" className={styles.link}>
              Settings
            </Link>
            . For a copy of your data, use{' '}
            <Link href="/settings/export" className={styles.link}>
              Download my data
            </Link>
            .
          </p>
        )}
      </section>
    </main>
  )
}
