import Link from 'next/link'
import Image from 'next/image'
import {
  ArrowRight,
  ArrowLeftRight,
  Compass,
  BookOpen,
  Heart,
  MessageCircle,
} from 'lucide-react'
import { platformConfig } from '@/lib/platforms'
import type { Platform } from '@rosso/shared-types'
import { HeroReveal } from '@/components/marketing/HeroReveal'
import { HeroAmbientVideo } from '@/components/marketing/hero-ambient-video'
import { IdentityMarquee } from '@/components/marketing/IdentityMarquee'
import { RecapJourneyScroll } from '@/components/marketing/RecapJourneyScroll'
import styles from './marketing.module.css'
import type { Metadata } from 'next'
import { AnaSayfaYapisalVeri } from '@/components/seo/structured-data'

/**
 * Ana sayfa metadata'sı.
 *
 * ⚠ Başlık ŞABLONA girmez (`title.absolute`): kök şablon "%s — Rosso"
 * ekliyor ve burada "Rosso — … — Rosso" çıkardı. Ana sayfa markanın
 * kendisi, alt sayfası değil.
 *
 * Metin hero'nun sesiyle aynı ("Spotify ne dinlediğini gösterir, Rosso
 * seni anlatır") — arama sonucunda gördüğü cümleyle sayfada karşılaştığı
 * cümlenin aynı olması, tıklayan kişiye "doğru yere geldim" dedirtir.
 */
export const metadata: Metadata = {
  title: { absolute: 'Rosso — müzik kimliğin' },
  description:
    'Spotify ne dinlediğini gösterir, Rosso seni anlatır. Dinleme geçmişini ' +
    'tek yerde topla; recap, journey ve müzik kimliğini keşfet.',
  alternates: { canonical: '/' },
  /*
   * ⚠ `openGraph` burada TAMAMEN yeniden tanımlanıyor — Next bu nesneyi
   * kök layout'unkiyle BİRLEŞTİRMEZ, değiştirir. İlk yazımda `images`
   * atlanmıştı ve ölçüldü (2026-08-21): ana sayfada `og:image` meta'da
   * hiç yoktu — yani EN ÇOK PAYLAŞILACAK sayfa görselsiz çıkıyordu.
   * Blog sayfasında vardı çünkü o kendi bloğunu tanımlamıyor.
   */
  openGraph: {
    title: 'Rosso — müzik kimliğin',
    description: 'Spotify ne dinlediğini gösterir, Rosso seni anlatır.',
    url: '/',
    type: 'website',
    siteName: 'Rosso',
    locale: 'tr_TR',
    images: [
      { url: '/opengraph-image', width: 1200, height: 630, alt: 'Rosso — müzik kimliğin' },
    ],
  },
}

/** Omurga: kimlik → dönem → üretim → bağlantı (vitrin sonrası özet). */
const FEATURES = [
  {
    icon: Compass,
    title: 'Müzik kimliğin',
    text: 'Yılların verisinden profil kartı ve kelimeler. Skor değil — ayna.',
  },
  {
    icon: BookOpen,
    title: 'Recap ve Journey',
    text: 'Aylık aynalar ve ömür boyu arşiv. Değişimini zaman içinde gör.',
  },
  {
    icon: ArrowLeftRight,
    title: 'Kendi listelerini kur',
    text: 'Dinleme geçmişinden çalma listesi — dönem, tür veya ruh hâline göre.',
  },
  {
    icon: Heart,
    title: 'Ortak frekans',
    text: 'Aynı müziği dinleyenlerle tanış — yüze değil, zevke göre.',
  },
  {
    icon: MessageCircle,
    title: 'Sohbet',
    text: 'Eşleştiğin kişilerle konuş. Müzik zaten ortak dilin.',
  },
  // 2026-08-14 — "Hikâyeni taşı / recap slaytlarını dışarı paylaş" kartı KALDIRILDI.
  // Efendim'in kararı: *"Recap paylaşıma gerek yok, recap kişiye özel kalsın…
  // dikkat et UI kısmında da gözükmesin."* Kart var olmayan bir özelliğin sözünü
  // veriyordu (kullanıcı testinde recap'te tek paylaş butonu bulunmadı).
]

const PLATFORMS: Platform[] = ['spotify']

const STEPS = [
  {
    n: '01',
    title: 'Spotify\'ını bağla',
    desc: 'Hesabını güvenle bağla — dinleme geçmişin Rosso\'ya açılır, verin sende kalır.',
  },
  {
    n: '02',
    title: 'Anlam çıkar',
    desc: 'Dinleme geçmişinden kimlik kelimeleri, aylık recap\'ler ve Journey hazırlanır. Sayı değil — anlam.',
  },
  {
    n: '03',
    title: 'Kendini gör',
    desc: 'Profilini keşfet, dönemlerini hatırla. İstersen aynı müziği dinleyenlerle tanış.',
  },
]

export default function LandingPage() {
  return (
    <main className={styles.main}>
      <AnaSayfaYapisalVeri />
      {/* ── Hero viewport ── Tam viewport sinematik Apple-design sahnesi */}
      <div className={styles.heroViewport}>
        {/* Tam ekran / tam yatay viewport video katmanı */}
        <HeroAmbientVideo />

        {/* Ön plan metin & CTA katmanı */}
        <section className={styles.hero}>
          <div className={styles.heroContent}>
            <HeroReveal delay={0}>
              <div className={styles.heroBrandBadge}>
                <span className={styles.heroBrandMarkWrap}>
                  <Image
                    src="/brand/rosso-mark.png"
                    alt=""
                    width={18}
                    height={18}
                    className={styles.heroBrandMark}
                    priority
                  />
                </span>
                <span className={styles.heroBrandLabel}>Müzik Kimliği Platformu</span>
              </div>
              <h1 className={styles.heroTitle}>
                <span className={styles.heroAccent}>ROSSO</span>
              </h1>
            </HeroReveal>

            <HeroReveal delay={0.08}>
              <p className={styles.heroLead}>
                <span className={styles.heroLeadMuted}>
                  Spotify ne dinlediğini gösterir.
                </span>
                <span className={styles.heroLeadStatement}>
                  Rosso <em className={styles.leadEmphasis}>seni</em> anlatır.
                </span>
              </p>
            </HeroReveal>

            <HeroReveal delay={0.14}>
              <div className={styles.heroFoot}>
                <Link href="/register" prefetch={false} className={styles.ctaPrimary}>
                  Ücretsiz başla
                  <ArrowRight size={18} aria-hidden />
                </Link>
                <div className={styles.heroTrust} aria-label="Desteklenen platformlar">
                  {PLATFORMS.map((p) => (
                    <span
                      key={p}
                      className={styles.heroTrustDot}
                      style={{ background: platformConfig[p].color }}
                      aria-hidden
                    />
                  ))}
                  <span className={styles.heroTrustCopy}>
                    <span className={styles.heroTrustPlatform}>Spotify</span>
                  </span>
                  <span className="sr-only">
                    {PLATFORMS.map((p) => platformConfig[p].label).join(', ')} destekleniyor
                  </span>
                </div>
              </div>
            </HeroReveal>
          </div>
        </section>

        {/* ── Identity marquee ── Persona motorunun örnek çıktıları */}
        <IdentityMarquee />
      </div>

      {/* ── Vitrin — önce kanıt: uygulama içi yüz (landing-page-rehberi §2) ── */}
      <RecapJourneyScroll />

      {/* ── Özellikler — vitrin sonrası kapsam özeti ── */}
      <section className={styles.features} aria-label="Özellikler">
        <div className={styles.featuresAtmosphere} aria-hidden>
          <div className={styles.featuresAtmosphereRose} />
          <div className={styles.featuresAtmosphereViolet} />
          <div className={styles.featuresAtmosphereSpot} />
        </div>
        <div className={styles.sectionHeader}>
          <span className={styles.sectionTag}>Derinlik</span>
          <h2 className={styles.sectionTitle}>İstatistikten öteye</h2>
          <p className={styles.sectionLead}>
            Aynı veri modeli üzerinde kimlik, dönem ve bağlantı — tek ekosistem.
          </p>
        </div>
        <div className={styles.featureGroup}>
          <div className={styles.featureGrid}>
            {FEATURES.slice(0, 3).map(({ icon: Icon, title, text }, index) => (
              <article key={title} className={styles.feature}>
                <div className={styles.featureTopRow}>
                  <span className={styles.featureIndex} aria-hidden>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div className={styles.featureIconWrap}>
                    <Icon className={styles.featureIcon} size={22} strokeWidth={1.5} aria-hidden />
                  </div>
                </div>
                <h3 className={styles.featureTitle}>{title}</h3>
                <p className={styles.featureText}>{text}</p>
              </article>
            ))}
          </div>
        </div>
        <div className={styles.featureGroup}>
          <div className={styles.featureGrid}>
            {FEATURES.slice(3).map(({ icon: Icon, title, text }, index) => (
              <article key={title} className={styles.feature}>
                <div className={styles.featureTopRow}>
                  <span className={styles.featureIndex} aria-hidden>
                    {String(index + 4).padStart(2, '0')}
                  </span>
                  <div className={styles.featureIconWrap}>
                    <Icon className={styles.featureIcon} size={22} strokeWidth={1.5} aria-hidden />
                  </div>
                </div>
                <h3 className={styles.featureTitle}>{title}</h3>
                <p className={styles.featureText}>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section className={styles.howItWorks} aria-label="Nasıl çalışır">
        <div className={styles.sectionHeader}>
          <span className={styles.sectionTag}>Süreç</span>
          <h2 className={styles.sectionTitle}>Üç adım, bir kapı</h2>
          <p className={styles.sectionLead}>
            Kayıt olduktan sonra ne olacağını bil — sürpriz yok, birkaç dakika.
          </p>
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
        <div className={styles.ctaBandVignette} aria-hidden />
        <div className={styles.ctaBandInner}>
          <p className={styles.ctaBandEpilogue} aria-hidden>
            Son
          </p>
          <h2 className={styles.ctaBandTitle}>Perde burada açılıyor</h2>
          <p className={styles.ctaBandSub}>
            Spotify&apos;ını bağla; müzik kimliğin birkaç dakikada hazır. Şimdilik ücretsiz.
          </p>
          <Link href="/register" prefetch={false} className={`${styles.ctaPrimary} ${styles.ctaPrimaryFinale}`}>
            Ücretsiz başla
            <ArrowRight size={18} aria-hidden />
          </Link>
        </div>
      </section>

    </main>
  )
}
