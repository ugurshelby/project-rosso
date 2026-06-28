import type { Metadata } from 'next'
import Link from 'next/link'
import { Check, Minus } from 'lucide-react'
import styles from './pricing.module.css'

export const metadata: Metadata = {
  title: 'Fiyatlandırma — Rosso',
  description: 'Müzik geçmişin senin. Ücretsiz başla, ihtiyacın olunca yükselt.',
}

const PLANS = [
  {
    name: 'Free',
    description: 'Başlamak için her şey — kart gerekmez.',
    price: '₺0',
    unit: '/ay',
    features: [
      'Spotify dinleme geçmişi yükleme',
      'Recap ve müzikal kimlik (/taste)',
      'Aylık otomatik Top 50 listesi',
      'Tek platform bağlantısı',
    ],
    cta: 'Ücretsiz başla',
    ctaHref: '/register',
    featured: false,
  },
  {
    name: 'Pro',
    description: 'Tüm platformlar, sınırsız taşıma, gece senkronizasyonu.',
    price: '₺79',
    unit: '/ay',
    features: [
      "Free'deki her şey dahil",
      'Üç platform birden bağlama',
      'Sınırsız playlist taşıma',
      'Gece otomatik senkronizasyon',
      'Öncelikli işleme kuyruğu',
    ],
    cta: "Pro'ya geç",
    ctaHref: '/register?plan=pro',
    featured: true,
  },
] as const

const COMPARISON_ROWS = [
  {
    feature: 'Platform bağlantısı',
    free: '1 platform',
    pro: '3 platform',
  },
  {
    feature: 'Playlist taşıma',
    free: '3/ay',
    pro: 'Sınırsız',
  },
  {
    feature: 'Recap & müzikal kimlik',
    free: true,
    pro: true,
  },
  {
    feature: 'Aylık otomatik Top playlist',
    free: true,
    pro: true,
  },
  {
    feature: 'Gece senkronizasyonu',
    free: false,
    pro: true,
  },
  {
    feature: 'Öncelikli işleme kuyruğu',
    free: false,
    pro: true,
  },
]

function CellValue({ value }: { value: string | boolean }) {
  if (typeof value === 'boolean') {
    return value ? (
      <span className={styles.checkIcon} aria-label="Dahil">
        <Check size={16} aria-hidden />
      </span>
    ) : (
      <span className={styles.dashIcon} aria-label="Dahil değil">
        <Minus size={16} aria-hidden />
      </span>
    )
  }
  return <span>{value}</span>
}

export default function PricingPage() {
  return (
    <main className={styles.wrapper}>
      <header className={styles.hero}>
        <div className={styles.eyebrow}>Fiyatlandırma</div>
        <h1 className={styles.title}>Sade, dürüst fiyatlandırma</h1>
        <p className={styles.lead}>
          Müzik geçmişin senin. Ücretsiz başla, ihtiyacın olunca yükselt.
        </p>
      </header>

      <div className={styles.planGrid}>
        {PLANS.map((plan) => (
          <div
            key={plan.name}
            className={`${styles.planCard} ${plan.featured ? styles.planCardFeatured : ''}`}
          >
            {plan.featured && (
              <span className={styles.planBadge}>Önerilen</span>
            )}
            <h2 className={styles.planName}>{plan.name}</h2>
            <p className={styles.planDesc}>{plan.description}</p>

            <div className={styles.planPrice}>
              <span className={styles.planPriceAmount}>{plan.price}</span>
              <span className={styles.planPriceUnit}>{plan.unit}</span>
            </div>

            <ul className={styles.planFeatures}>
              {plan.features.map((f) => (
                <li key={f} className={styles.planFeature}>
                  <Check
                    size={14}
                    className={styles.planFeatureIcon}
                    aria-hidden
                  />
                  {f}
                </li>
              ))}
            </ul>

            <Link
              href={plan.ctaHref}
              className={`${styles.planCta} ${
                plan.featured ? styles.planCtaFeatured : styles.planCtaDefault
              }`}
            >
              {plan.cta}
            </Link>
          </div>
        ))}
      </div>

      <section className={styles.comparison} aria-label="Plan karşılaştırması">
        <h2 className={styles.comparisonTitle}>Ne fark eder?</h2>
        <table className={styles.comparisonTable}>
          <thead>
            <tr>
              <th scope="col">Özellik</th>
              <th scope="col">Free</th>
              <th scope="col">Pro</th>
            </tr>
          </thead>
          <tbody>
            {COMPARISON_ROWS.map((row) => (
              <tr key={row.feature}>
                <td>{row.feature}</td>
                <td>
                  <CellValue value={row.free} />
                </td>
                <td>
                  <CellValue value={row.pro} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <p className={styles.note}>
        Tüm planlar KDV dahildir. İstediğin zaman iptal edebilirsin.{' '}
        <Link href="/blog" className={styles.noteLink}>
          Gizlilik ve veri politikası
        </Link>
      </p>
    </main>
  )
}
