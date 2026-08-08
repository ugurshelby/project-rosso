import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Check, Minus } from 'lucide-react'
import { MarketingAtmosphere } from '@/components/marketing/MarketingAtmosphere'
import styles from './pricing.module.css'

export const metadata: Metadata = {
  title: 'Fiyatlandırma — Rosso',
  description:
    'Kimlik ve recap ücretsiz kalır. Taşıma ve eşitleme Pro katmanında — alfa boyunca hepsi açık.',
}

type PlanFeature = { label: string; planned?: boolean }

const PLANS = [
  {
    name: 'Free',
    description: 'Tek platform, tam recap ve dinleme profili. Kart istenmez.',
    price: '₺0',
    unit: '/ay',
    state: 'Şimdi kullanılabilir',
    features: [
      { label: 'Spotify dinleme geçmişi yükleme' },
      { label: 'Recap ve dinleme profili' },
      { label: 'Aylık otomatik Top 50 listesi' },
      { label: 'Tek platform bağlantısı' },
    ] as PlanFeature[],
    cta: 'Hikâyeni başlat',
    ctaHref: '/register',
    featured: false,
  },
  {
    name: 'Pro',
    description: 'Üç platform, sınırsız taşıma, gece eşitleme — maliyeti yüksek işler.',
    price: 'Ücretsiz',
    unit: 'alfa boyunca',
    state: 'Planlanan katman',
    features: [
      { label: "Free'deki her şey dahil" },
      { label: 'Üç platform birden bağlama', planned: true },
      { label: 'Sınırsız playlist taşıma', planned: true },
      { label: 'Gece otomatik eşitleme', planned: true },
      { label: 'Öncelikli işleme', planned: true },
    ] as PlanFeature[],
    cta: 'Hikâyeni başlat',
    ctaHref: '/register',
    featured: true,
  },
] as const

const COMPARISON_ROWS = [
  { feature: 'Platform bağlantısı', free: '1 platform', pro: '3 platform' },
  { feature: 'Playlist taşıma', free: '3/ay', pro: 'Sınırsız' },
  { feature: 'Recap ve dinleme profili', free: true, pro: true },
  { feature: 'Aylık otomatik Top playlist', free: true, pro: true },
  { feature: 'Gece eşitlemesi', free: false, pro: true },
  { feature: 'Öncelikli işleme', free: false, pro: true },
]

function CellValue({ value }: { value: string | boolean }) {
  if (typeof value === 'boolean') {
    return value ? (
      <span className={styles.checkIcon} role="img" aria-label="Dahil">
        <Check size={16} aria-hidden />
      </span>
    ) : (
      <span className={styles.dashIcon} role="img" aria-label="Dahil değil">
        <Minus size={16} aria-hidden />
      </span>
    )
  }
  return <span>{value}</span>
}

export default function PricingPage() {
  return (
    <main className={`mkt-page ${styles.wrapper}`}>
      <MarketingAtmosphere />

      <header className={styles.hero}>
        <div className={styles.eyebrow}>Planlar</div>
        <h1 className={styles.title}>Alfa — ödeme yok</h1>
        <p className={styles.lead}>
          Kimlik ve recap ücretsiz kalacak; platformlar arası taşıma ve gece
          eşitleme Pro katmanında. Alfa boyunca hepsi açık — kalıcı fiyatlar
          yayın öncesi duyurulur.
        </p>
      </header>

      <div className={styles.planGrid}>
        {PLANS.map((plan) => (
          <div
            key={plan.name}
            className={`${styles.planCard} ${plan.featured ? styles.planCardFeatured : ''}`}
          >
            <div className={styles.planHead}>
              <h2 className={styles.planName}>{plan.name}</h2>
              <span
                className={`${styles.planState} ${
                  plan.featured ? styles.planStatePlanned : ''
                }`}
              >
                {plan.state}
              </span>
            </div>
            <p className={styles.planDesc}>{plan.description}</p>

            <div className={styles.planPrice}>
              <span className={styles.planPriceAmount}>{plan.price}</span>
              <span className={styles.planPriceUnit}>{plan.unit}</span>
            </div>

            <ul className={styles.planFeatures}>
              {plan.features.map((f) => (
                <li key={f.label} className={styles.planFeature}>
                  <Check
                    size={14}
                    className={styles.planFeatureIcon}
                    aria-hidden
                  />
                  <span>{f.label}</span>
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
        <div className={styles.comparisonHead}>
          <h2 className={styles.comparisonTitle}>Ne fark eder</h2>
          <p className={styles.comparisonNote}>
            Temel kimlik her planda. Pro, taşıma ve eşitleme yükünü taşır —
            alfa boyunca hepsi ücretsiz.
          </p>
        </div>
        <div className={styles.comparisonScroll}>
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
        </div>
      </section>

      <section className={styles.ctaBand} aria-label="Alfaya katıl">
        <div className={styles.ctaBandGlow} aria-hidden />
        <div className={styles.ctaBandVignette} aria-hidden />
        <div className={styles.ctaBandInner}>
          <p className={styles.ctaBandEpilogue} aria-hidden>
            Son
          </p>
          <h2 className={styles.ctaBandTitle}>Alfa boyunca ödeme yok</h2>
          <p className={styles.ctaBandSub}>
            Kart istenmez. Erken katılanlar fiyatlandırmanın nasıl olması
            gerektiğine de yön verir.
          </p>
          <Link href="/register" className={styles.ctaBandButton}>
            Hikâyeni başlat
            <ArrowRight size={18} aria-hidden />
          </Link>
        </div>
      </section>

      <p className={styles.note}>
        Alfa boyunca ödeme yok, kart istenmez. Verin senin — satılmaz, reklam
        için kullanılmaz. Ayrıntı{' '}
        <Link href="/privacy" className={styles.noteLink}>
          gizlilik politikasında
        </Link>
        .
      </p>
    </main>
  )
}
