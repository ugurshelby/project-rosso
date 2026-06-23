import Link from 'next/link'
import { ArrowRight, ArrowLeftRight, BarChart3, Sparkles, Check, Play } from 'lucide-react'
import { platformConfig } from '@/lib/platforms'
import type { Platform } from '@/types/database'
import { HeroReveal } from '@/components/marketing/HeroReveal'
import styles from './marketing.module.css'

const FEATURES = [
  {
    icon: ArrowLeftRight,
    title: "Kütüphaneni taşı",
    text: "Spotify, Apple Music ve YouTube Music arasında playlist'lerini ISRC eşleştirmesiyle taşı. Bulunamayanlar tek tek raporlanır.",
    tag: 'Migration',
    size: 'large',
  },
  {
    icon: BarChart3,
    title: "Recap ve müzikal kimlik",
    text: "Dinleme örüntülerin, en sadık sanatçıların, yıllar içindeki değişimin.",
    tag: 'Analytics',
    size: 'small',
  },
  {
    icon: Sparkles,
    title: "Otomatik playlist",
    text: "Her ayın 1'inde \"Nisan 2025 — Top 50\" listeler otomatik oluşur ve platformlara eklenir.",
    tag: 'Automation',
    size: 'small',
  },
]

const PLATFORMS: Platform[] = ['spotify', 'apple_music', 'yt_music']

const STATS = [
  { value: '3', label: 'Platform' },
  { value: '100%', label: 'ISRC Eşleştirme' },
  { value: '0', label: 'Veri Kaybı' },
]

const STEPS = [
  {
    n: '01',
    title: 'Platformunu bağla',
    desc: 'Spotify, Apple Music veya YouTube Music hesabını OAuth ile güvenle bağla.',
  },
  {
    n: '02',
    title: 'Hedefi seç',
    desc: "Kütüphaneni taşımak istediğin platformu belirt. Rosso ISRC ile eşleştirme yapar.",
  },
  {
    n: '03',
    title: 'Hazır',
    desc: "Playlist'lerin hedef platformda hazır. Bulunamayanlar detaylı raporla sana sunulur.",
  },
]

export default function LandingPage() {
  return (
    <main className={styles.main}>
      <div className={styles.ambientOrb1} aria-hidden />
      <div className={styles.ambientOrb2} aria-hidden />

      {/* ── Hero ── */}
      <section className={styles.hero}>
        <HeroReveal delay={0}>
          <div className={styles.eyebrowWrap}>
            <span className={styles.eyebrowDot} aria-hidden />
            <span className={styles.eyebrow}>Müzik hafızasın, tek yerde</span>
          </div>
        </HeroReveal>

        <HeroReveal delay={0.06}>
          <h1 className={styles.heroTitle}>
            <span className={styles.heroAccent}>ROSSO</span>
          </h1>
        </HeroReveal>

        <HeroReveal delay={0.12}>
          <p className={styles.heroLead}>
            Rosso, üç platform arasında kütüphaneni taşır, dinleme geçmişini
            okunabilir bir hikayeye dönüştürür ve müzikal kimliğini ortaya çıkarır.
          </p>
        </HeroReveal>

        <HeroReveal delay={0.18}>
          <div className={styles.heroActions}>
            <Link href="/register" className={styles.ctaPrimary}>
              Ücretsiz başla
              <ArrowRight size={18} aria-hidden />
            </Link>
            <Link href="/pricing" className={styles.ctaSecondary}>
              <Play size={15} aria-hidden />
              Nasıl çalışır?
            </Link>
          </div>
        </HeroReveal>

        <HeroReveal delay={0.24}>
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
        </HeroReveal>

        <HeroReveal delay={0.30}>
          <div className={styles.statsRow} aria-label="Rakamlarla Rosso">
            {STATS.map(({ value, label }) => (
              <div key={label} className={styles.statItem}>
                <span className={styles.statValue}>{value}</span>
                <span className={styles.statLabel}>{label}</span>
              </div>
            ))}
          </div>
        </HeroReveal>
      </section>

      {/* ── Feature bento ── */}
      <section className={styles.features} aria-label="Özellikler">
        <div className={styles.sectionHeader}>
          <span className={styles.sectionTag}>Özellikler</span>
          <h2 className={styles.sectionTitle}>Her şey bir arada</h2>
        </div>
        <div className={styles.featureBento}>
          {FEATURES.map(({ icon: Icon, title, text, tag, size }, i) => (
            <article
              key={title}
              className={[
                styles.feature,
                size === 'large' ? styles.featureLarge : styles.featureSmall,
              ].join(' ')}
              data-index={i}
            >
              <div className={styles.featureTopRow}>
                <div className={styles.featureIconWrap}>
                  <Icon className={styles.featureIcon} size={22} strokeWidth={1.5} aria-hidden />
                </div>
                <span className={styles.featureTag}>{tag}</span>
              </div>
              <h3 className={styles.featureTitle}>{title}</h3>
              <p className={styles.featureText}>{text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ── How it works ── */}
      <section className={styles.howItWorks} aria-label="Nasıl Çalışır">
        <div className={styles.sectionHeader}>
          <span className={styles.sectionTag}>Süreç</span>
          <h2 className={styles.sectionTitle}>3 adımda tamamlanır</h2>
        </div>
        <ol className={styles.steps}>
          {STEPS.map(({ n, title, desc }) => (
            <li key={n} className={styles.step}>
              <span className={styles.stepNumber}>{n}</span>
              <div>
                <h3 className={styles.stepTitle}>{title}</h3>
                <p className={styles.stepDesc}>{desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ── CTA band ── */}
      <section className={styles.ctaBand}>
        <div className={styles.ctaBandGlow} aria-hidden />
        <div className={styles.ctaBandInner}>
          <div className={styles.ctaBandBadge}>
            <Check size={13} aria-hidden />
            Ücretsiz &middot; Kayıt gerektirmez
          </div>
          <h2 className={styles.ctaBandTitle}>Müzik geçmişin seni bekliyor.</h2>
          <p className={styles.ctaBandSub}>
            Bugün bağlan, 5 dakikada kütüphaneni taşı.
          </p>
          <Link href="/register" className={styles.ctaPrimary}>
            Hesabını oluştur
            <ArrowRight size={18} aria-hidden />
          </Link>
        </div>
      </section>

    </main>
  )
}
