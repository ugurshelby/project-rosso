import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight } from 'lucide-react'
import { platformConfig } from '@/lib/platforms'
import type { Platform } from '@rosso/shared-types'
import { HeroReveal } from '@/components/marketing/HeroReveal'
import { HeroAmbientImage } from '@/components/marketing/hero-ambient-image'
import { IdentityMarquee } from '@/components/marketing/IdentityMarquee'
import { RecapJourneyScroll } from '@/components/marketing/RecapJourneyScroll'
import { DepthEcosystemSection } from '@/components/marketing/DepthEcosystemSection'
import { ProcessStreamSection } from '@/components/marketing/ProcessStreamSection'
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



const PLATFORMS: Platform[] = ['spotify']



export default function LandingPage() {
  return (
    <main className={styles.main}>
      <AnaSayfaYapisalVeri />
      {/* ── Hero viewport ── Tam viewport sinematik Apple-design sahnesi */}
      <div className={styles.heroViewport}>
        {/* 4:3 crop-free sinematik görsel katmanı */}
        <HeroAmbientImage />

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

      {/* ── Derinlik / İstatistikten Öteye — Müzik Ekosistemi (DATA → IDENTITY → TIME → CREATION → SOCIAL) ── */}
      <DepthEcosystemSection />

      {/* ── Süreç — Kesintisiz Zaman Çizgisi Akışı (Connected Timeline Stream) ── */}
      <ProcessStreamSection />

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
