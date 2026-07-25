import Link from 'next/link'
import {
  ArrowRight,
  ArrowLeftRight,
  Compass,
  BookOpen,
  Share2,
  Check,
  Heart,
  MessageCircle,
} from 'lucide-react'
import { platformConfig } from '@/lib/platforms'
import type { Platform } from '@rosso/shared-types'
import { HeroReveal } from '@/components/marketing/HeroReveal'
import { IdentityMarquee } from '@/components/marketing/IdentityMarquee'
import styles from './marketing.module.css'

/** Ürün vaatleri — eşit ağırlık, sakin ürün dili. 2026-07-18 (Efendim
 *  revizyonu): "artık Rosso'nun sunduğu deneyimi tam olarak temsil etmiyor —
 *  sosyal özellikler de burada anlatılmalı." 4 → 6 kart: taşıma+recap+profil
 *  (müzik tarafı) + eşleşme+mesajlaşma+Journey (sosyal/keşif tarafı). */
const FEATURES = [
  {
    icon: ArrowLeftRight,
    title: 'Çalma listesi taşıma',
    text: 'Spotify, Apple Music ve YouTube Music arasında playlistlerini taşı. Eşleşmeyenler raporda görünür.',
  },
  {
    icon: Compass,
    title: 'Müzik kimliği',
    text: 'Yılların dinleme verisinden profil kartı ve kimlik kelimeleri çıkarır — skor değil, ayna.',
  },
  {
    icon: BookOpen,
    title: 'Recap & Journey',
    text: 'Aylık ve yıllık özetler; dinleme geçmişin zaman içinde nasıl değiştiğini anlatan bir arşiv.',
  },
  {
    icon: Heart,
    title: 'Müzik zevkine göre eşleşme',
    text: 'Ortak sanatçı ve tür örtüşmesine göre, gerçekten aynı müziği dinleyen insanlarla eşleş.',
  },
  {
    icon: MessageCircle,
    title: 'Mesajlaşma & sosyal keşif',
    text: 'Eşleştiğin kişilerle sohbet et, profilleri keşfet — müzik zevkin üzerinden bağlantı kur.',
  },
  {
    icon: Share2,
    title: 'Paylaşım',
    text: 'Kimlik kartlarını ve recap slaytlarını hikâye formatında paylaş.',
  },
]

const PLATFORMS: Platform[] = ['spotify', 'apple_music', 'yt_music']

const STATS = [{ value: '3 platform', label: 'tek arşiv' }]

// 2026-07-18 (Efendim: "Rosso'nun nasıl çalıştığı daha anlaşılır şekilde
// ifade edilmeli") — adımlar yalnız taşıma mekaniğini değil, taşımadan
// sonraki gerçek deneyimi de anlatır (kimlik + eşleşme).
const STEPS = [
  {
    n: '01',
    title: 'Platformunu bağla',
    desc: 'Spotify, Apple Music veya YouTube Music hesabını güvenle bağla — geçmiş dinleme verini de içe aktarabilirsin.',
  },
  {
    n: '02',
    title: 'Rosso geçmişini okur',
    desc: 'Dinleme verinden müzik kimliğini, kelimelerini ve dönemsel değişimini çıkarır. Playlistlerini de platformlar arasında eşleştirir.',
  },
  {
    n: '03',
    title: 'Kendini gör, keşfet',
    desc: 'Profilin, aylık/yıllık recap\'in ve kimlik kartın hazır. Dilersen aynı müziği dinleyenlerle eşleş, sohbet et.',
  },
]

// Recap kart iskeleti — gerçek ekran kaydı gelene kadar önizleme içeriği.
const RECAP_PREVIEW = {
  period: 'Mayıs 2026',
  fusionTitle: 'Uykusuz Indie Ayı',
  volumeRaw: '2.340 dakika',
  volumeFramed: 'Yani 39 saat — tek ayda.',
  topTrack: 'En çok dinlediğin şarkı 41 kez çaldı. Bu ayın kimliği bu.',
}

export default function LandingPage() {
  return (
    <main className={styles.main}>
      <div className={styles.ambientOrb1} aria-hidden />
      <div className={styles.ambientOrb2} aria-hidden />

      {/* ── Hero viewport ── Hero + marquee birlikte ilk ekrana (100dvh) sığar;
          marquee her zaman hero'nun dip şeridi olarak görünür. */}
      <div className={styles.heroViewport}>
      {/* ── Hero ── KATMAN 2 (2026-07-24): masaüstünde asimetrik iki-kolon
          (landing-design.md §5 "masaüstünde asimetrik"). Sol = metin/CTA,
          sağ = dekoratif floating recap kart yığını — "hero sağı boş" +
          "müzik kimliği yok" şikayetini (bug raporu) çözer. Mobilde tek kolon,
          görsel sütun gizlenir (yatay scroll yok). */}
      <section className={styles.hero}>
        <div className={styles.heroContent}>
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
            <p>
              Müzik geçmişin senin. Rosso onu{' '}
              <em className={styles.leadEmphasis}>anlatır</em> — platformlar arasında
              taşır, yıllardır dinlediğin müziği özetler ve dinleme alışkanlıklarını
              gösterir.
            </p>
          </div>
        </HeroReveal>

        <HeroReveal delay={0.18}>
          <div className={styles.heroActions}>
            {/* "Nasıl Çalışır" kaldırıldı, tek net aksiyon kaldı (2026-07-18,
                Efendim: "ilk aksiyon daha net ve daha doğru yönlendirme
                yapmalı"). Metin "Kayıt Ol"a çevrildi. */}
            <Link href="/register" className={styles.ctaPrimary}>
              Kayıt ol
              <ArrowRight size={18} aria-hidden />
            </Link>
          </div>
        </HeroReveal>

        <HeroReveal delay={0.24}>
          {/* Platform metinleri/tekrarı kaldırıldı (2026-07-18, Efendim:
              "gereksiz tekrar oluşturuyor") — yalnız renk noktaları kalır,
              sade bir "3 platform destekleniyor" imzası. */}
          <div className={styles.platformStrip} aria-label="Desteklenen platformlar">
            {PLATFORMS.map((p) => (
              <span
                key={p}
                className={styles.platformDotOnly}
                style={{ background: platformConfig[p].color }}
                aria-hidden
              />
            ))}
            <span className="sr-only">
              {PLATFORMS.map((p) => platformConfig[p].label).join(', ')} destekleniyor
            </span>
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
        </div>

        {/* Sağ görsel sütun — dekoratif floating kartlar (aria-hidden, sunum). */}
        <HeroReveal delay={0.2} className={styles.heroVisual}>
          <div className={styles.floatCards} aria-hidden>
            <div className={`${styles.floatCard} ${styles.floatCardBack}`}>
              <span className={styles.floatCardEyebrow}>2024</span>
              <span className={styles.floatCardTitle}>Gece Yarısı Cazcısı</span>
            </div>
            <div className={`${styles.floatCard} ${styles.floatCardMid}`}>
              <span className={styles.floatCardEyebrow}>Nisan 2026</span>
              <span className={styles.floatCardTitle}>Melankolik Indie Ayı</span>
              <span className={styles.floatCardMeta}>1.980 dakika · 34 sanatçı</span>
            </div>
            <div className={`${styles.floatCard} ${styles.floatCardFront}`}>
              <span className={styles.floatCardEyebrow}>Müzikal Kimlik</span>
              <span className={styles.floatCardTitle}>Sakin · Katmanlı · Gece</span>
              <div className={styles.floatCardDots}>
                {PLATFORMS.map((p) => (
                  <span
                    key={p}
                    className={styles.floatCardDot}
                    style={{ background: platformConfig[p].color }}
                  />
                ))}
              </div>
            </div>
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
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <article key={title} className={styles.feature}>
              <div className={styles.featureTopRow}>
                <div className={styles.featureIconWrap}>
                  <Icon className={styles.featureIcon} size={22} strokeWidth={1.5} aria-hidden />
                </div>
              </div>
              <h3 className={styles.featureTitle}>{title}</h3>
              <p className={styles.featureText}>{text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ── Önizleme ── Gerçek Recap kartının görsel dilini taşıyan statik
          önizleme (2026-07-18, Efendim: "burada gerçek bir Recap ekranı
          kullanılmasını istiyorum" — hangi ekranın kullanılacağına dair
          nihai karar birlikte verilecek; bu, kapanış kartı estetiğine
          (story-deck ClosingCard) en yakın statik temsilci — kart-üstü
          rozet + dönem + kaynaşma başlığı + istatistik şeridi + kapanış
          notu, tam ekran deck deneyiminin küçük bir aynası). */}
      <section className={styles.liveDemo} aria-label="Ürün önizlemesi">
        <div className={styles.sectionHeader}>
          <span className={styles.sectionTag}>Önizleme</span>
          <h2 className={styles.sectionTitle}>
            Wrapped bir yılı gösterir.
            <br />
            Rosso tüm geçmişini.
          </h2>
        </div>

        {/* FAZ C (2026-07-25, bug raporu): tek kart yerine 3'lü stack — Wrapped
            "WOW" hissi. Arka 2 kart dekoratif (aria-hidden), vurucu istatistiklerle;
            ön kart tam recap önizlemesi. */}
        <div className={styles.demoFrame}>
          <div className={`${styles.recapCard} ${styles.recapStackBack2}`} aria-hidden>
            <span className={styles.recapStackEyebrow}>Synthwave Romantiği</span>
            <span className={styles.recapStackStat}>Gece 02:13</span>
          </div>
          <div className={`${styles.recapCard} ${styles.recapStackBack1}`} aria-hidden>
            <span className={styles.recapStackEyebrow}>Zirve Ayı</span>
            <span className={styles.recapStackStat}>2.340 dakika</span>
          </div>
          <div className={`${styles.recapCard} ${styles.recapStackFront}`}>
            <div className={styles.recapCardTopRow}>
              <span className={styles.recapPeriod}>{RECAP_PREVIEW.period}</span>
              <span className={styles.recapBadge}>Aylık Recap</span>
            </div>
            <h3 className={styles.recapFusionTitle}>{RECAP_PREVIEW.fusionTitle}</h3>
            <div className={styles.recapVolume}>
              <span className={styles.recapVolumeRaw}>{RECAP_PREVIEW.volumeRaw}</span>
              <span className={styles.recapVolumeFramed}>{RECAP_PREVIEW.volumeFramed}</span>
            </div>
            <p className={styles.recapTopTrack}>{RECAP_PREVIEW.topTrack}</p>
            <div className={styles.recapCardFooter}>
              <span className={styles.recapMark}>ROSSO</span>
              <span className={styles.recapPageTag}>05/12</span>
            </div>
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
            Alfa — ödeme yok
          </div>
          <h2 className={styles.ctaBandTitle}>Dinleme geçmişin hazır</h2>
          <p className={styles.ctaBandSub}>
            Bağlan, kütüphaneni taşı. Alfa boyunca ücretsiz.
          </p>
          <Link href="/register" className={styles.ctaPrimary}>
            Ücretsiz başla
            <ArrowRight size={18} aria-hidden />
          </Link>
        </div>
      </section>

    </main>
  )
}
