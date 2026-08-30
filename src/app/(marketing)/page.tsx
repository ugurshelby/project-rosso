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
      {/* ── Hero viewport ── Reklam & ikna paneli: sinematik koyu kapı */}
      <div className={styles.heroViewport}>
        <div className={styles.heroAtmosphere} aria-hidden>
          <div className={styles.heroAtmosphereOrbWarm} />
          <div className={styles.heroAtmosphereOrbCool} />
          <div className={styles.heroAtmospherePortal} />
          <div className={styles.heroAtmosphereVignette} />
          <div className={styles.heroAtmosphereGrain} />
        </div>

      {/* ── Hero ── KATMAN 2 (2026-07-24): masaüstünde asimetrik iki-kolon
          (landing-design.md §5 "masaüstünde asimetrik"). Sol = metin/CTA,
          sağ = dekoratif floating recap kart yığını — "hero sağı boş" +
          "müzik kimliği yok" şikayetini (bug raporu) çözer. Mobilde tek kolon,
          görsel sütun gizlenir (yatay scroll yok). */}
      <section className={styles.hero}>
        <div className={styles.heroContent}>
            <HeroReveal delay={0}>
              <h1 className={styles.heroTitle}>
                <span className={styles.heroAccent}>ROSSO</span>
              </h1>
            </HeroReveal>

            <HeroReveal delay={0.1}>
              <p className={styles.heroLead}>
                <span className={styles.heroLeadMuted}>
                  Spotify ne dinlediğini gösterir.
                </span>
                <span className={styles.heroLeadStatement}>
                  Rosso <em className={styles.leadEmphasis}>seni</em> anlatır.
                </span>
              </p>
            </HeroReveal>

            <HeroReveal delay={0.16}>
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

        {/* Sağ görsel sütun — Journey / Recap / Kimlik önizleme yığını. */}
        <HeroReveal delay={0.2} className={styles.heroVisual}>
          {/* `inert`: mobilde bu yığın yatay scroll-snap şeride dönüşüyor
              (FAZ 1). Kaydırılabilir kutular klavyeyle odaklanabilir olur;
              `aria-hidden` bir öğeye odaklanmak ekran okuyucu kullanıcısını
              "duyurulmayan" bir alana düşürür. `inert` hem odağı hem
              etkileşimi kapatır — dekoratif olduğu için kayıp yok. */}
          {/* 🔴 M7 (2026-08-09) — LCP KÖK NEDENİ BURASIYDI.
              Ölçüm (canlı, 4x CPU + Slow 4G): LCP zinciri
                3.252ms brand → 6.916ms IMG → 6.988ms heroAccent
              Yani hero METNİ, bir GÖRSELİN arkasında sıraya girmişti.
              Üç kart ~1.1 MB indiriyordu (twilight-seeker tek başına 403 KB)
              ve hepsi 420ms'de AYNI ANDA başlıyordu — Slow 4G'de bant
              genişliği için yarışıyorlardı.

              Bu blok zaten `aria-hidden inert` — yani DEKORATİF. Dekoratif
              bir görselin LCP metnini 4 saniye geciktirmesi kabul edilemez.
              Üçü de `loading="lazy"` + `fetchPriority="low"` yapıldı;
              `night-melancholist` "high" idi, o da düşürüldü. */}
          <div className={styles.floatCards} aria-hidden inert>
            {/* Journey — arka katman */}
            <div
              className={`${styles.floatCard} ${styles.floatCardBack} ${styles.floatCardJourney}`}
            >
              <span className={styles.floatCardEyebrow}>Journey · 2024</span>
              <div className={styles.floatCardArt}>
                <Image
                  src="/vibe-cards/memory-collector.webp"
                  alt=""
                  width={1500}
                  height={1500}
                  /*
                   * Kaynak 1500×1500 ama floatCardArt — ölçüldü: en geniş 288px.
                   * `sizes` OLMADAN Next tam boyutu indirir — twilight-seeker
                   * 93px kutuda 403KB iniyordu (260 kat fazla piksel).
                   */
                  sizes="288px"
                  loading="lazy"
                  draggable={false}
                />
              </div>
              <p className={styles.floatCardTitle}>
                <span className={styles.floatCardTitleLine}>Keşif patlaması</span>
                <span className={styles.floatCardTitleAccent}>yılı</span>
              </p>
              <span className={styles.floatCardMeta}>Hip-Hop · 6 yıl veri</span>
            </div>

            {/* Recap — orta katman */}
            <div
              className={`${styles.floatCard} ${styles.floatCardMid} ${styles.floatCardRecap}`}
            >
              <div className={styles.floatCardCoverStage}>
                <Image
                  src="/vibe-cards/night-melancholist.webp"
                  alt=""
                  width={1500}
                  height={1500}
                  /*
                   * Kaynak 1500×1500 ama floatCardCoverStage — ölçüldü: 288px.
                   * `sizes` OLMADAN Next tam boyutu indirir — twilight-seeker
                   * 93px kutuda 403KB iniyordu (260 kat fazla piksel).
                   */
                  sizes="288px"
                  loading="lazy"
                  draggable={false}
                />
                <div className={styles.floatCardCoverScrim} />
                <div className={styles.floatCardCoverTop}>
                  <span className={styles.floatCardPeriod}>Nisan 2026</span>
                  <span className={styles.floatCardCounter}>02 / 05</span>
                </div>
                <div className={styles.floatCardCoverBottom}>
                  <p className={styles.floatCardCoverTitle}>Melankolik Indie Ayı</p>
                  <span className={styles.floatCardCoverStats}>1.980 dk · 34 sanatçı</span>
                </div>
              </div>
            </div>

            {/* Kimlik — ön katman */}
            <div
              className={`${styles.floatCard} ${styles.floatCardFront} ${styles.floatCardIdentity}`}
            >
              <span className={styles.floatCardEyebrow}>Müzikal kimlik</span>
              <div className={styles.floatCardIdentityBody}>
                <div className={styles.floatCardIdentityArt}>
                  <Image
                    src="/vibe-cards/twilight-seeker.webp"
                    alt=""
                    width={1500}
                    height={1500}
                    /*
                     * Kaynak 1500×1500 ama floatCardIdentityArt — CSS max-height 132px.
                     * `sizes` OLMADAN Next tam boyutu indirir — twilight-seeker
                     * 93px kutuda 403KB iniyordu (260 kat fazla piksel).
                     */
                    sizes="132px"
                    loading="lazy"
                    draggable={false}
                  />
                </div>
                <div className={styles.floatCardIdentityCopy}>
                  <p className={styles.floatCardIdentityName}>Gece Kurdu</p>
                  <p className={styles.floatCardTraits}>
                    <span className={styles.floatCardTrait} data-tone="calm">
                      Sakin
                    </span>
                    <span className={styles.floatCardTraitSep} aria-hidden>
                      ·
                    </span>
                    <span className={styles.floatCardTrait} data-tone="layered">
                      Katmanlı
                    </span>
                    <span className={styles.floatCardTraitSep} aria-hidden>
                      ·
                    </span>
                    <span className={styles.floatCardTrait} data-tone="night">
                      Gece
                    </span>
                  </p>
                </div>
              </div>
              <div className={styles.floatCardDots}>
                {PLATFORMS.map((p) => (
                  <span
                    key={p}
                    className={styles.floatCardDot}
                    style={{ background: platformConfig[p].color }}
                  />
                ))}
                <span className={styles.floatCardDotLabel}>Spotify bağlı</span>
              </div>
            </div>
          </div>
        </HeroReveal>
      </section>

      {/* ── Identity marquee ── Persona motorunun örnek çıktıları. */}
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
