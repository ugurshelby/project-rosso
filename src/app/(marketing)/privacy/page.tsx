import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { MarketingAtmosphere } from '@/components/marketing/MarketingAtmosphere'
import { gizlilikEpostasi } from '@/lib/iletisim'
import styles from './privacy.module.css'

export const metadata: Metadata = {
  title: 'Privacy and data policy',
  description:
    'What data Rosso processes, why, and how you control it. GDPR-aligned data policy.',
  alternates: { canonical: '/privacy' },
}

const DATA_CATEGORIES: { name: string; purpose: string; retention: string }[] = [
  {
    name: 'Account info (email, display name)',
    purpose: 'Sign-in, session management, and contacting you.',
    retention: 'Until the account is deleted.',
  },
  {
    name: 'Platform connection tokens',
    purpose: 'Spotify library access.',
    retention: 'Until the connection is removed or the account is deleted (encrypted).',
  },
  {
    name: 'Listening events (play_events)',
    purpose: 'Recap, stats, and musical identity (Taste).',
    retention: 'Until the account is deleted.',
  },
  {
    name: 'Spotify export ZIP files',
    purpose: 'Importing past listening data.',
    retention: 'May be deleted after processing; at latest when the account is deleted.',
  },
]

export default function PrivacyPage() {
  const gizlilikAdresi = gizlilikEpostasi()

  return (
    <main className={`mkt-page ${styles.wrapper}`}>
      <MarketingAtmosphere />
      <Link href="/" className={styles.backLink}>
        <ArrowLeft size={16} aria-hidden />
        Home
      </Link>

      <h1 className={styles.title}>Privacy and data policy</h1>
      <p className={styles.lead}>
        Rosso brings your music history together. We only process what the product
        needs and leave control with you. Below: what we collect, why, and how
        you delete it.
      </p>

      <section className={styles.section}>
        <h2 className={styles.heading}>Categories of data we process</h2>
        <div className={styles.tableScroll}>
          <table className={styles.table}>
          <thead>
            <tr>
              <th>Data</th>
              <th>Purpose</th>
              <th>Retention</th>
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
        <h2 className={styles.heading}>Data we don’t collect</h2>
        <p className={styles.body}>
          We don’t store IP addresses. The <code>ip_addr</code> field in a Spotify
          export is not processed; it is not written to any table, log, or error
          record. The identity file (<code>identity.json</code>) is processed only
          during import and then deleted.
        </p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>Your rights</h2>
        <p className={styles.body}>
          Under GDPR you can access, correct, and delete your data. You can
          permanently delete your account and everything tied to it from{' '}
          <Link href="/settings" className={styles.link}>
            Settings → Account
          </Link>
          . Deletion cannot be undone: listening events, playlists, platform
          connections, and files you uploaded are all removed.
        </p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>Contact</h2>
        {/*
          ⚠ Sabit `privacy@rosso.app` YAZILMAZ — `rosso.app` bize ait
          değil (bkz. `lib/iletisim.ts`). KVKK başvurusunu yabancı bir
          şirkete yönlendirmek yalnız kırık değil, yasal olarak da yanlış.
          Adres tanımsızsa kullanıcıyı ÇALIŞAN bir yola gönderiyoruz:
          verilerin indirilmesi zaten uygulama içinden yapılabiliyor.
        */}
        {gizlilikAdresi ? (
          <p className={styles.body}>
            For data requests or questions, reach us at{' '}
            <a href={`mailto:${gizlilikAdresi}`} className={styles.link}>
              {gizlilikAdresi}
            </a>
            .
          </p>
        ) : (
          <p className={styles.body}>
            Download a copy of your data from{' '}
            <Link href="/settings/export" className={styles.link}>
              Settings &rsaquo; Download my data
            </Link>
            . To delete your account, use the account section on{' '}
            <Link href="/settings" className={styles.link}>
              Settings
            </Link>
            .
          </p>
        )}
      </section>
    </main>
  )
}
