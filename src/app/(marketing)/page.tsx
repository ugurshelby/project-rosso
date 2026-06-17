import Link from 'next/link'
import { ArrowRight, ArrowLeftRight, BarChart3, Sparkles } from 'lucide-react'
import { platformConfig } from '@/lib/platforms'
import type { Platform } from '@/types/database'
import styles from './marketing.module.css'

const FEATURES = [
  {
    icon: ArrowLeftRight,
    title: 'Kütüphaneni taşı',
    text: 'Spotify, Apple Music ve YouTube Music arasında playlist’lerini ISRC eşleştirmesiyle taşı. Bulunamayanlar tek tek raporlanır.',
  },
  {
    icon: BarChart3,
    title: 'Recap ve müzikal kimlik',
    text: 'Ne kadar dinlediğini değil, kim olduğunu gör: dinleme örüntülerin, en sadık sanatçıların, yıllar içindeki değişimin.',
  },
  {
    icon: Sparkles,
    title: 'Kendiliğinden playlist',
    text: 'Her ayın 1’inde “Nisan 2025 — Top 50” gibi listeler otomatik oluşur ve seçtiğin platformlara eklenir. Sen hiçbir şey yapmazsın.',
  },
]

const PLATFORMS: Platform[] = ['spotify', 'apple_music', 'yt_music']

export default function LandingPage() {
  return (
    <main>
      {/* Hero — tez: müzik geçmişin senin, onu tek yere getir */}
      <section className={styles.hero}>
        <span className={styles.eyebrow}>Müzik hafızan, tek yerde</span>
        <h1 className={styles.heroTitle}>
          Dinlediğin her şey bir <span className={styles.heroAccent}>arşiv</span>.
          Ona sahip çık.
        </h1>
        <p className={styles.heroLead}>
          Rosso, üç platform arasında kütüphaneni taşır, dinleme geçmişini
          okunabilir bir hikâyeye dönüştürür ve müzikal kimliğini ortaya çıkarır.
        </p>
        <div className={styles.heroActions}>
          <Link href="/register" className={styles.ctaPrimary}>
            Ücretsiz başla
            <ArrowRight size={18} aria-hidden />
          </Link>
          <Link href="/pricing" className={styles.ctaSecondary}>
            Planları gör
          </Link>
        </div>

        <div className={styles.platformStrip}>
          {PLATFORMS.map((p) => (
            <span key={p} className={styles.platformItem}>
              <span
                className={styles.platformDot}
                style={{ background: platformConfig[p].color }}
                aria-hidden
              />
              {platformConfig[p].label}
            </span>
          ))}
        </div>
      </section>

      {/* Feature grid */}
      <section className={styles.features} aria-label="Özellikler">
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <article key={title} className={styles.feature}>
            <Icon className={styles.featureIcon} size={28} strokeWidth={1.5} aria-hidden />
            <h2 className={styles.featureTitle}>{title}</h2>
            <p className={styles.featureText}>{text}</p>
          </article>
        ))}
      </section>

      {/* CTA band */}
      <section className={styles.ctaBand}>
        <h2 className={styles.ctaBandTitle}>Müzik geçmişin seni bekliyor.</h2>
        <Link href="/register" className={styles.ctaPrimary}>
          Hesabını oluştur
          <ArrowRight size={18} aria-hidden />
        </Link>
      </section>
    </main>
  )
}
