import type { Metadata } from 'next'
import { PricingCard, type PricingPlan } from '@/components/marketing/pricing-card'
import styles from './pricing.module.css'

export const metadata: Metadata = {
  title: 'Fiyatlandırma — Rosso',
}

const PLANS: PricingPlan[] = [
  {
    name: 'Free',
    description: 'Başlamak için her şey',
    price: '₺0',
    unit: '/ay',
    features: [
      'Spotify dinleme geçmişi yükleme',
      'Recap ve müzikal kimlik',
      'Aylık otomatik Top 50',
      'Tek platform bağlantısı',
    ],
    cta: 'Ücretsiz başla',
  },
  {
    name: 'Pro',
    description: 'Tüm platformlar, sınırsız taşıma',
    price: '₺79',
    unit: '/ay',
    features: [
      'Free’deki her şey',
      'Üç platform birden bağlama',
      'Sınırsız playlist taşıma',
      'Gece otomatik senkronizasyon',
      'Öncelikli işleme',
    ],
    cta: 'Pro’ya geç',
    featured: true,
  },
]

export default function PricingPage() {
  return (
    <main className={styles.wrapper}>
      <header className={styles.header}>
        <h1 className={styles.title}>Sade fiyatlandırma</h1>
        <p className={styles.lead}>
          Müzik geçmişin senin. Ücretsiz başla, ihtiyacın olunca yükselt.
        </p>
      </header>
      <div className={styles.grid}>
        {PLANS.map((plan) => (
          <PricingCard key={plan.name} plan={plan} />
        ))}
      </div>
    </main>
  )
}
