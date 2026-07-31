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
import { RecapJourneyScroll } from '@/components/marketing/RecapJourneyScroll'
import styles from './marketing.module.css'

/** Ürün vaatleri — eşit ağırlık, sakin ürün dili. 2026-07-18 (Efendim
 *  revizyonu): "artık Rosso'nun sunduğu deneyimi tam olarak temsil etmiyor —
 *  sosyal özellikler de burada anlatılmalı." 4 → 6 kart: taşıma+recap+profil
 *  (müzik tarafı) + eşleşme+mesajlaşma+Journey (sosyal/keşif tarafı). */
const FEATURES = [
  {
    icon: ArrowLeftRight,
    title: 'Çalma listesi oluştur',
    text: 'Dinleme geçmişinden yeni Spotify çalma listeleri kur — dönem, tür veya ruh haline göre.',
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

const PLATFORMS: Platform[] = ['spotify']

const STATS = [{ value: 'Spotify', label: 'tek arşiv' }]

// 2026-07-18 (Efendim: "Rosso'nun nasıl çalıştığı daha anlaşılır şekilde
// ifade edilmeli") — adımlar yalnız taşıma mekaniğini değil, taşımadan
// sonraki gerçek deneyimi de anlatır (kimlik + eşleşme).
const STEPS = [
  {
    n: '01',
    title: 'Platformunu bağla',
    desc: 'Spotify hesabını güvenle bağla — geçmiş dinleme verini de içe aktarabilirsin.',
  },
  {
    n: '02',
    title: 'Rosso geçmişini okur',
    desc: 'Dinleme verinden müzik kimliğini, kelimelerini ve dönemsel değişimini çıkarır.',
  },
  {
    n: '03',
    title: 'Kendini gör, keşfet',
    desc: 'Profilin, aylık/yıllık recap\'in ve kimlik kartın hazır. Dilersen aynı müziği dinleyenlerle eşleş, sohbet et.',
  },
]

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
              <em className={styles.leadEmphasis}>anlatır</em> — yıllardır dinlediğin
              müziği özetler ve dinleme alışkanlıklarını gösterir.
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

        {/* Sağ görsel sütun — dekoratif floating recap kart yığını (aria-hidden).
            Her kart kendi renk dünyası: caz / indie / kimlik — merak uyandıran
            önizleme, tek tip koyu kutu değil (2026-07-30). */}
        <HeroReveal delay={0.2} className={styles.heroVisual}>
          <div className={styles.floatCards} aria-hidden>
            <div
              className={`${styles.floatCard} ${styles.floatCardBack} ${styles.floatCardJazz}`}
            >
              <span className={styles.floatCardEyebrow}>2024</span>
              <p className={styles.floatCardTitle}>
                <span className={styles.floatCardTitleLine}>Gece Yarısı</span>
                <span className={styles.floatCardTitleAccent}>Cazcısı</span>
              </p>
              <span className={styles.floatCardVibe}>gece oturumu</span>
            </div>
            <div
              className={`${styles.floatCard} ${styles.floatCardMid} ${styles.floatCardIndie}`}
            >
              <span className={styles.floatCardEyebrow}>Nisan 2026</span>
              <p className={styles.floatCardTitle}>
                <span className={styles.floatCardTitleLine}>Melankolik</span>
                <span className={styles.floatCardTitleAccent}>Indie Ayı</span>
              </p>
              <span className={styles.floatCardMeta}>1.980 dakika · 34 sanatçı</span>
              <div className={styles.floatCardMeter} aria-hidden>
                <span className={styles.floatCardMeterFill} />
              </div>
            </div>
            <div
              className={`${styles.floatCard} ${styles.floatCardFront} ${styles.floatCardIdentity}`}
            >
              <span className={styles.floatCardEyebrow}>Müzikal Kimlik</span>
              <p className={styles.floatCardTraits}>
                <span className={styles.floatCardTrait} data-tone="calm">Sakin</span>
                <span className={styles.floatCardTraitSep} aria-hidden>·</span>
                <span className={styles.floatCardTrait} data-tone="layered">Katmanlı</span>
                <span className={styles.floatCardTraitSep} aria-hidden>·</span>
                <span className={styles.floatCardTrait} data-tone="night">Gece</span>
              </p>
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

      {/* ── Önizleme — scroll-scrub recap/journey (viewport sabit, modüller sırayla) ── */}
      <RecapJourneyScroll />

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
