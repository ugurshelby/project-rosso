import type { Metadata } from 'next'
import Link from 'next/link'
import { SubscriptionCard } from '@/components/design/subscription-card'
import styles from './pricing.module.css'

export const metadata: Metadata = {
  title: 'Fiyatlandırma — Rosso',
}

const PLANS = [
  {
    name: 'Free',
    description: 'Başlamak için her şey',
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
    description: 'Tüm platformlar, sınırsız taşıma',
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
]

export default function PricingPage() {
  return (
    <main className={styles.wrapper}>
      <header className={styles.header}>
        <div className={styles.eyebrow}>Fiyatlandırma</div>
        <h1 className={styles.title}>Sade, dürüst fiyatlandırma</h1>
        <p className={styles.lead}>
          Müzik geçmişin senin. Ücretsiz başla, ihtiyacın olunca yükselt.
        </p>
      </header>

      <div className={styles.grid}>
        {PLANS.map((plan) => (
          <SubscriptionCard
            key={plan.name}
            {...plan}
            onCta={() => {}}
          />
        ))}
      </div>

      <p className={styles.note}>
        Tüm planlar KDV dahildir. İstediğin zaman iptal edebilirsin.{' '}
        <Link href="/blog" className={styles.noteLink}>
          Daha fazla bilgi
        </Link>
      </p>
    </main>
  )
}
