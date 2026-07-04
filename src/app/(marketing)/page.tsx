import Link from 'next/link'
import {
  ArrowRight,
  ArrowLeftRight,
  Compass,
  BookOpen,
  Share2,
  Check,
  Play,
} from 'lucide-react'
import { platformConfig } from '@/lib/platforms'
import type { Platform } from '@/types/database'
import { HeroReveal } from '@/components/marketing/HeroReveal'
import { IdentityMarquee } from '@/components/marketing/IdentityMarquee'
import styles from './marketing.module.css'

/** Dört ana ürün vaadi — eşit ağırlık, sakin ürün dili. */
const FEATURES = [
  {
    icon: ArrowLeftRight,
    title: 'Playlist taşıma',
    text: 'Spotify, Apple Music ve YouTube Music arasında playlistlerini taşı. Eşleşmeyenler raporda görünür.',
    tag: 'Playlist',
  },
  {
    icon: Compass,
    title: 'Dinleme profili',
    text: 'Dinleme alışkanlıklarını analiz eder ve müzik profillerini oluşturur.',
    tag: 'Taste',
  },
  {
    icon: BookOpen,
    title: 'Recap',
    text: 'Dinleme geçmişini dönem dönem özetler. Yılların birikimini tek bakışta görürsün.',
    tag: 'Recap',
  },
  {
    icon: Share2,
    title: 'Paylaşım',
    text: 'Müzik profilini ve recap özetlerini paylaş.',
    tag: 'Social',
  },
]

const PLATFORMS: Platform[] = ['spotify', 'apple_music', 'yt_music']

const STATS = [
  { value: '3', label: 'Platform' },
  { value: '100%', label: 'ISRC eşleştirme' },
  { value: '0', label: 'Veri kaybı' },
]

const STEPS = [
  {
    n: '01',
    title: 'Platformunu bağla',
    desc: 'Spotify, Apple Music veya YouTube Music hesabını güvenle bağla.',
  },
  {
    n: '02',
    title: 'Hedefi seç',
    desc: 'Taşımak istediğin platformu seç. Rosso şarkıları eşleştirir.',
  },
  {
    n: '03',
    title: 'Hazır',
    desc: 'Playlistlerin hedef platformda hazır. Bulunamayanlar raporda listelenir.',
  },
]

// Recap kart iskeleti — gerçek ekran kaydı gelene kadar önizleme içeriği.
const RECAP_PREVIEW = {
  period: 'Mayıs 2026',
  fusionTitle: 'Uykusuz Indie Ayı',
  volumeRaw: '2.340 dakika',
  volumeFramed: 'Yani 39 saat.',
  topTrack: 'En çok dinlediğin şarkı 41 kez çaldı.',
}

export default function LandingPage() {
  return (
    <main className={styles.main}>
      <div className={styles.ambientOrb1} aria-hidden />
      <div className={styles.ambientOrb2} aria-hidden />

      {/* ── Hero viewport ── Hero + marquee birlikte ilk ekrana (100dvh) sığar;
          marquee her zaman hero'nun dip şeridi olarak görünür. */}
      <div className={styles.heroViewport}>
      {/* ── Hero ── */}
      <section className={styles.hero}>
        <HeroReveal delay={0}>
          <div className={styles.eyebrowWrap}>
            <span className={styles.eyebrowDot} aria-hidden />
            <span className={styles.eyebrow}>Müzik geçmişin, tek yerde</span>
          </div>
        </HeroReveal>

        <HeroReveal delay={0.06}>
          <h1 className={styles.heroTitle}>
            <span className={styles.heroAccent}>ROSSO</span>
          </h1>
        </HeroReveal>

        <HeroReveal delay={0.12}>
          <div className={styles.heroLead}>
            <p>Rosso müzik geçmişini tek yerde toplar.</p>
            <p>
              Kütüphaneni platformlar arasında taşır, yıllardır dinlediğin müziği
              anlamlandırır ve müzik alışkanlıklarını gösterir.
            </p>
          </div>
        </HeroReveal>

        <HeroReveal delay={0.18}>
          <div className={styles.heroActions}>
            <Link href="/register" className={styles.ctaPrimary}>
              Müziğini taşımaya başla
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

      {/* ── Identity marquee ── Persona motorunun örnek çıktıları. */}
      <IdentityMarquee />
      </div>

      {/* ── Features: desktop 4 kolon eşit kart; mobil tek kolon ── */}
      <section className={styles.features} aria-label="Özellikler">
        <div className={styles.sectionHeader}>
          <span className={styles.sectionTag}>Özellikler</span>
          <h2 className={styles.sectionTitle}>Ne yapar</h2>
        </div>
        <div className={styles.featureGrid}>
          {FEATURES.map(({ icon: Icon, title, text, tag }) => (
            <article key={tag} className={styles.feature}>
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

      {/* ── Önizleme ── Gerçek ekran kaydı gelene kadar recap kartı. */}
      <section className={styles.liveDemo} aria-label="Ürün önizlemesi">
        <div className={styles.sectionHeader}>
          <span className={styles.sectionTag}>Önizleme</span>
          <h2 className={styles.sectionTitle}>
            Wrapped bir yılı gösterir.
            <br />
            Rosso tüm geçmişini.
          </h2>
        </div>

        <div className={styles.demoFrame}>
          {/* TODO: gerçek ekran kaydı → /public/demo/recap-flow.mp4
              <video autoPlay muted loop playsInline className={styles.demoVideo}>
                <source src="/demo/recap-flow.mp4" type="video/mp4" />
              </video> */}
          <div className={styles.recapCard}>
            <span className={styles.recapPeriod}>{RECAP_PREVIEW.period}</span>
            <h3 className={styles.recapFusionTitle}>{RECAP_PREVIEW.fusionTitle}</h3>
            <div className={styles.recapVolume}>
              <span className={styles.recapVolumeRaw}>{RECAP_PREVIEW.volumeRaw}</span>
              <span className={styles.recapVolumeFramed}>{RECAP_PREVIEW.volumeFramed}</span>
            </div>
            <p className={styles.recapTopTrack}>{RECAP_PREVIEW.topTrack}</p>
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section className={styles.howItWorks} aria-label="Nasıl çalışır">
        <div className={styles.sectionHeader}>
          <span className={styles.sectionTag}>Süreç</span>
          <h2 className={styles.sectionTitle}>Üç adımda tamamlanır</h2>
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
            Alfa aşaması · şimdilik ücretsiz
          </div>
          <h2 className={styles.ctaBandTitle}>Dinleme geçmişin hazır</h2>
          <p className={styles.ctaBandSub}>
            Bağlan, kütüphaneni taşı. Alfa boyunca ücretsiz.
          </p>
          <Link href="/register" className={styles.ctaPrimary}>
            Rosso&apos;yu dene
            <ArrowRight size={18} aria-hidden />
          </Link>
        </div>
      </section>

    </main>
  )
}
