import Link from 'next/link'
import { ArrowRight, ArrowLeftRight, BarChart3, Sparkles, Check, Play } from 'lucide-react'
import { platformConfig } from '@/lib/platforms'
import type { Platform } from '@/types/database'
import { HeroReveal } from '@/components/marketing/HeroReveal'
import { IdentityMarquee } from '@/components/marketing/IdentityMarquee'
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

// recap-module.md §2.2 kart iskeletinden — "ham veri → çerçeve → duygu" formülü.
// Gerçek ekran kaydı gelene kadar canlı önizlemenin placeholder içeriği.
const RECAP_PREVIEW = {
  period: 'Mayıs 2026',
  fusionTitle: 'Uykusuz Indie Ayı',
  volumeRaw: '2.340 dakika',
  volumeFramed: 'Yani 39 tam saat — bir haftanın uyanık zamanının neredeyse tamamı.',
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

      {/* ── Identity marquee ── Cooldock'un widget şeridi tekniği, Rosso'nun
          persona motorunun gerçek çıktılarıyla dolu. Jenerik ikon yok — bunlar
          kullanıcıların gerçekten alacağı kimlik etiketleri. */}
      <IdentityMarquee />
      </div>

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

      {/* ── Live demo ── Cooldock'un autoplay video tekniği. Gerçek ürün ekran
          kaydı buraya gelmeli — jenerik mockup değil, gerçek migration veya
          recap akışının kaydı en güçlü güven sinyali. Kayıt hazır olana kadar
          recap kartı önizlemesi placeholder olarak duruyor. */}
      <section className={styles.liveDemo} aria-label="Ürün önizlemesi">
        <div className={styles.sectionHeader}>
          <span className={styles.sectionTag}>Canlı önizleme</span>
          <h2 className={styles.sectionTitle}>Wrapped bir parti, Rosso bir günlük</h2>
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

      {/* ── CTA band ── Cooldock'un kıtlık taktiği yerine dürüst erken-erişim
          çerçevesi: rosso-identity.md §2 madde 8 "Lehine çerçeveleme" ilkesiyle
          tutarlı — sahte "6 spot kaldı" değil, gerçek durumu şeffaf söylüyor. */}
      <section className={styles.ctaBand}>
        <div className={styles.ctaBandGlow} aria-hidden />
        <div className={styles.ctaBandInner}>
          <div className={styles.ctaBandBadge}>
            <Check size={13} aria-hidden />
            Alfa aşaması &middot; İlk kullanıcılardan biri ol
          </div>
          <h2 className={styles.ctaBandTitle}>Müzik geçmişin seni bekliyor.</h2>
          <p className={styles.ctaBandSub}>
            Bugün bağlan, 5 dakikada kütüphaneni taşı. Erken katılanlar, Rosso
            şekillenirken sesini doğrudan ürüne taşıyor.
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
