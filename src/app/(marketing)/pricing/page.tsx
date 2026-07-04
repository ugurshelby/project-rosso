import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Check, Minus } from 'lucide-react'
import styles from './pricing.module.css'

export const metadata: Metadata = {
  title: 'Fiyatlandırma — Rosso',
  description:
    'Müzik geçmişin senin. Rosso alfa aşamasında — tüm özellikler, Pro dahil, şimdilik ücretsiz.',
}

type PlanFeature = { label: string; planned?: boolean }

const PLANS = [
  {
    name: 'Free',
    description: 'Başlamak için her şey — kart gerekmez.',
    price: '₺0',
    unit: '/ay',
    state: 'Şimdi kullanılabilir',
    features: [
      { label: 'Spotify dinleme geçmişi yükleme' },
      { label: 'Recap ve müzikal kimlik (/taste)' },
      { label: 'Aylık otomatik Top 50 listesi' },
      { label: 'Tek platform bağlantısı' },
    ] as PlanFeature[],
    cta: 'Ücretsiz başla',
    ctaHref: '/register',
    featured: false,
  },
  {
    name: 'Pro',
    description: 'Tüm platformlar, sınırsız taşıma, gece senkronizasyonu.',
    price: 'Ücretsiz',
    unit: 'alfa boyunca',
    state: 'Planlanan katman',
    features: [
      { label: "Free'deki her şey dahil" },
      { label: 'Üç platform birden bağlama', planned: true },
      { label: 'Sınırsız playlist taşıma', planned: true },
      { label: 'Gece otomatik senkronizasyon', planned: true },
      { label: 'Öncelikli işleme kuyruğu', planned: true },
    ] as PlanFeature[],
    cta: 'Alfaya katıl',
    ctaHref: '/register',
    featured: true,
  },
] as const

const COMPARISON_ROWS = [
  { feature: 'Platform bağlantısı', free: '1 platform', pro: '3 platform' },
  { feature: 'Playlist taşıma', free: '3/ay', pro: 'Sınırsız' },
  { feature: 'Recap & müzikal kimlik', free: true, pro: true },
  { feature: 'Aylık otomatik Top playlist', free: true, pro: true },
  { feature: 'Gece senkronizasyonu', free: false, pro: true },
  { feature: 'Öncelikli işleme kuyruğu', free: false, pro: true },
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
          Müzik geçmişin senin. Rosso şu an alfa aşamasında — aşağıdaki tüm
          özellikler, Pro dahil, ücretsiz. Kalıcı fiyatlandırma launch öncesi
          netleşecek ve önceden duyurulacak.
        </p>
        <div className={styles.alphaBadge}>
          <Check size={13} aria-hidden />
          Alfa aşaması &middot; şu an her şey ücretsiz
        </div>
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
                  {f.planned && (
                    <span className={styles.plannedTag}>planlanan</span>
                  )}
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
          <h2 className={styles.comparisonTitle}>Ne fark eder?</h2>
          <p className={styles.comparisonNote}>
            Pro sütunu, planlanan katmanı gösterir — alfa boyunca hepsi
            ücretsiz açık.
          </p>
        </div>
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

      <section className={styles.ctaBand} aria-label="Alfaya katıl">
        <div className={styles.ctaBandGlow} aria-hidden />
        <div className={styles.ctaBandInner}>
          <h2 className={styles.ctaBandTitle}>Fiyat değil, önce güven.</h2>
          <p className={styles.ctaBandSub}>
            Alfa boyunca ödeme yok, kart istenmez. Erken katılanlar, Rosso
            şekillenirken fiyatlandırmanın nasıl olması gerektiğine de yön verir.
          </p>
          <Link href="/register" className={styles.ctaBandButton}>
            Hesabını oluştur
            <ArrowRight size={18} aria-hidden />
          </Link>
        </div>
      </section>

      <p className={styles.note}>
        Alfa boyunca ödeme yok, kart istenmez. Verini nasıl işlediğimizi
        okumak için{' '}
        <Link href="/privacy" className={styles.noteLink}>
          gizlilik ve veri politikası
        </Link>
        .
      </p>
    </main>
  )
}
