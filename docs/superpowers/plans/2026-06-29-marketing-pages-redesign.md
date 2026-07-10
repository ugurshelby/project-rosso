# Marketing Sayfaları Yeniden Tasarımı — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pricing sayfasını 3 plana (Free/Pro/Pro+) genişlet; About ve FAQ sayfalarını sıfırdan ekle; navigation'ı güncelle.

**Architecture:** Her sayfa kendi route klasöründe (`page.tsx` + `*.module.css`) Server Component olarak yaşar. FAQ'daki accordion tek Client Component (`FAQItem`) içerir, geri kalan her şey server-side. Pricing ve karşılaştırma verisi aynı dosyada `as const` obje olarak tutulur — ayrı veri katmanı yok.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript strict, CSS Modules (var(--color-*) custom properties), lucide-react ikonları.

## Global Constraints

- TypeScript strict — `any` yasak, kaçış tipi yok
- CSS: yalnızca mevcut `var(--color-*)`, `var(--space-*)`, `var(--text-*)`, `var(--font-geist-mono)` custom property'leri
- AI slop yok: saf siyah, neon, "AI moru", generic template pattern yasak
- `prefers-reduced-motion` tüm animasyonlarda zorunlu
- Mobil breakpoint: `max-width: 640px`
- `npm run build` + `npm run lint` + `npm run type-check` — her task sonunda 0 hata
- Commit mesajları Türkçe, anlamlı, kısa

---

## Dosya Haritası

| Dosya | İşlem | Sorumluluk |
|---|---|---|
| `src/app/(marketing)/pricing/page.tsx` | Değiştirilir | 3 plan verisi, karşılaştırma tablosu, mini FAQ |
| `src/app/(marketing)/pricing/pricing.module.css` | Değiştirilir | 3 kart grid, Pro+ renk varyantı, mini FAQ accordion |
| `src/components/marketing/pricing-card.tsx` | Değiştirilir | `ctaHref` prop eklenir, Pro+ badge desteği |
| `src/components/marketing/marketing-nav.tsx` | Değiştirilir | Hakkında + SSS linkleri |
| `src/app/(marketing)/about/page.tsx` | Yeni | Hero, origin story, pillars, değerler, CTA |
| `src/app/(marketing)/about/about.module.css` | Yeni | About sayfa stilleri |
| `src/app/(marketing)/faq/page.tsx` | Yeni | FAQ kategorileri, FAQItem accordion |
| `src/app/(marketing)/faq/faq.module.css` | Yeni | Accordion, kategori nav stilleri |

---

## Task 1: Pricing Sayfası — 3 Plan + Karşılaştırma Tablosu

**Files:**
- Modify: `src/app/(marketing)/pricing/page.tsx`
- Modify: `src/app/(marketing)/pricing/pricing.module.css`
- Modify: `src/components/marketing/pricing-card.tsx`

**Interfaces:**
- Produces: `PricingPlan` interface `ctaHref: string` ve `badge?: string` prop'larıyla genişler; `COMPARISON_ROWS` 3 sütunlu olur (`free | pro | proPlus`)

- [ ] **Adım 1: `pricing-card.tsx`'e `ctaHref` ve `badge` prop ekle**

```tsx
// src/components/marketing/pricing-card.tsx
import Link from 'next/link'
import { Check } from 'lucide-react'
import { cn } from '@/lib/cn'
import styles from './pricing-card.module.css'

export interface PricingPlan {
  name: string
  description: string
  price: string
  unit: string
  features: readonly string[]
  cta: string
  ctaHref: string
  featured?: boolean
  badge?: string
  variant?: 'default' | 'featured' | 'premium'
}

export function PricingCard({ plan }: { plan: PricingPlan }) {
  return (
    <div
      className={cn(
        styles.card,
        plan.variant === 'featured' && styles.cardFeatured,
        plan.variant === 'premium' && styles.cardPremium,
      )}
    >
      {plan.badge && (
        <span className={styles.badge}>{plan.badge}</span>
      )}
      <div className={styles.head}>
        <h2 className={styles.planName}>{plan.name}</h2>
        <p className={styles.planDesc}>{plan.description}</p>
        <div className={styles.priceRow}>
          <span className={styles.price}>{plan.price}</span>
          <span className={styles.priceUnit}>{plan.unit}</span>
        </div>
      </div>

      <ul className={styles.features}>
        {plan.features.map((f) => (
          <li key={f} className={styles.featureRow}>
            <Check className={styles.featureCheck} size={16} aria-hidden />
            {f}
          </li>
        ))}
      </ul>

      <div className={styles.cta}>
        <Link
          href={plan.ctaHref}
          className={
            plan.variant === 'featured'
              ? styles.ctaSolid
              : plan.variant === 'premium'
                ? styles.ctaPremium
                : styles.ctaOutline
          }
        >
          {plan.cta}
        </Link>
      </div>
    </div>
  )
}
```

- [ ] **Adım 2: `pricing-card.module.css`'de `cardPremium`, `ctaPremium`, `badge` stillerini kontrol et**

`pricing-card.module.css` dosyası varsa oku, yoksa aşağıdaki stilleri ekle. Dosya `src/components/marketing/pricing-card.module.css` yolunda olmalı:

```css
/* Mevcut stillere EKLENECEKler — mevcut kuralları silme */

.badge {
  display: inline-block;
  font-family: var(--font-geist-mono);
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--color-accent-fg);
  background: var(--color-accent);
  padding: 3px 10px;
  border-radius: 999px;
  margin-bottom: var(--space-4);
  width: fit-content;
}

.cardPremium {
  border-color: var(--color-border-strong);
  background: linear-gradient(
    160deg,
    rgba(139, 92, 246, 0.06) 0%,
    var(--color-bg-elevated) 60%
  );
}

.ctaPremium {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 12px var(--space-6);
  border-radius: 10px;
  font-size: var(--text-sm);
  font-weight: 600;
  letter-spacing: 0.01em;
  text-decoration: none;
  background: transparent;
  color: var(--color-text-primary);
  border: 1.5px solid var(--color-border-strong);
  transition: all 200ms ease;
}

.ctaPremium:hover {
  border-color: rgba(139, 92, 246, 0.5);
  background: rgba(139, 92, 246, 0.05);
}
```

- [ ] **Adım 3: `pricing/page.tsx`'i 3 planla yeniden yaz**

```tsx
// src/app/(marketing)/pricing/page.tsx
import type { Metadata } from 'next'
import Link from 'next/link'
import { Check, Minus, ChevronDown } from 'lucide-react'
import styles from './pricing.module.css'

export const metadata: Metadata = {
  title: 'Fiyatlandırma — Rosso',
  description: 'Müzik geçmişin senin. Ücretsiz başla, ihtiyacın olunca yükselt.',
}

const PLANS = [
  {
    name: 'Free',
    description: 'Başlamak için her şey — kart gerekmez.',
    price: '₺0',
    unit: '/ay',
    badge: undefined as string | undefined,
    variant: 'default' as const,
    features: [
      'Spotify veya YouTube Music bağlantısı (1 platform)',
      'Standart playlist taşıma (3 taşıma/ay)',
      'Yıllık Recap — müzikal kimlik özeti',
      'Temel dinleme istatistikleri',
    ],
    cta: 'Ücretsiz başla',
    ctaHref: '/register',
  },
  {
    name: 'Pro',
    description: 'Tüm platformlar, derin analitik, gece senkronizasyonu.',
    price: '₺99',
    unit: '/ay',
    badge: 'Önerilen',
    variant: 'featured' as const,
    features: [
      '3 platformu aynı anda bağla',
      'Sınırsız playlist taşıma',
      'Aylık Recap + gelişmiş müzikal kimlik analizi',
      'Dinleme trendi, tür dağılımı, sanatçı evrimi',
      'Gece otomatik senkronizasyon',
      'Öncelikli işleme kuyruğu',
    ],
    cta: "Pro'ya geç",
    ctaHref: '/register?plan=pro',
  },
  {
    name: 'Pro+',
    description: 'Sosyal görünürlük, eşleştirme motoru, öne çıkma hakları.',
    price: '₺179',
    unit: '/ay',
    badge: undefined as string | undefined,
    variant: 'premium' as const,
    features: [
      "Pro'daki tüm özellikler",
      'Eşleştirme motoruna tam erişim',
      'Öne çıkan yorum hakkı (3/ay)',
      'Eşleşmelerde öncelikli sıralama',
      'Mesaj ve yorumlarda üst görünürlük',
      'Özel Pro+ profil rozeti',
    ],
    cta: "Pro+'a geç",
    ctaHref: '/register?plan=proplus',
  },
] as const

type CellValue = string | boolean

const COMPARISON_ROWS: {
  feature: string
  free: CellValue
  pro: CellValue
  proPlus: CellValue
}[] = [
  { feature: 'Platform bağlantısı', free: '1', pro: '3', proPlus: '3' },
  { feature: 'Playlist taşıma', free: '3/ay', pro: 'Sınırsız', proPlus: 'Sınırsız' },
  { feature: 'Yıllık Recap', free: true, pro: true, proPlus: true },
  { feature: 'Aylık Recap', free: false, pro: true, proPlus: true },
  { feature: 'Gelişmiş müzikal analiz', free: false, pro: true, proPlus: true },
  { feature: 'Gece senkronizasyonu', free: false, pro: true, proPlus: true },
  { feature: 'Öncelikli işleme', free: false, pro: true, proPlus: true },
  { feature: 'Eşleştirme motoru', free: false, pro: false, proPlus: true },
  { feature: 'Öne çıkan yorum (3/ay)', free: false, pro: false, proPlus: true },
  { feature: 'Eşleşmelerde öncelik', free: false, pro: false, proPlus: true },
  { feature: 'Pro+ profil rozeti', free: false, pro: false, proPlus: true },
]

const MINI_FAQ = [
  {
    q: 'İstediğim zaman iptal edebilir miyim?',
    a: 'Evet, dilediğin zaman hesap ayarlarından planını iptal edebilirsin. Mevcut dönem sonu hizmet aktif kalır, para iadesi yapılmaz.',
  },
  {
    q: 'Yükseltme veya düşürme anında mı geçerli olur?',
    a: 'Yükseltme anında geçerli olur, fark günlük olarak hesaplanır. Düşürme bir sonraki fatura döneminde devreye girer.',
  },
  {
    q: 'Fiyatlar KDV dahil mi?',
    a: 'Evet, tüm fiyatlar KDV dahildir. Gizli ücret yoktur.',
  },
  {
    q: 'Free plan sonsuza kadar ücretsiz mi?',
    a: 'Evet. Free plan süresiz ücretsizdir, kart bilgisi gerekmez.',
  },
  {
    q: "Pro+ özellikleri henüz aktif değilse ne olur?",
    a: "Pro+ sosyal özellikleri aşamalı olarak açılmaktadır. Erken erişim sürecinde Pro+ kullanıcılarına öncelikli bildirim gönderilir.",
  },
]

function CellIcon({ value }: { value: CellValue }) {
  if (typeof value === 'boolean') {
    return value ? (
      <span className={styles.checkIcon} aria-label="Dahil">
        <Check size={15} aria-hidden />
      </span>
    ) : (
      <span className={styles.dashIcon} aria-label="Dahil değil">
        <Minus size={15} aria-hidden />
      </span>
    )
  }
  return <span className={styles.cellText}>{value}</span>
}

export default function PricingPage() {
  return (
    <main className={styles.wrapper}>
      <header className={styles.hero}>
        <div className={styles.eyebrow}>Fiyatlandırma</div>
        <h1 className={styles.title}>
          Müziğini daha iyi tanı,<br />doğru insanlarla buluş
        </h1>
        <p className={styles.lead}>
          Ücretsiz başla, ihtiyacın olduğunda yükselt. Gizli ücret yok.
        </p>
      </header>

      <div className={styles.planGrid}>
        {PLANS.map((plan) => (
          <div
            key={plan.name}
            className={[
              styles.planCard,
              plan.variant === 'featured' ? styles.planCardFeatured : '',
              plan.variant === 'premium' ? styles.planCardPremium : '',
            ].join(' ')}
          >
            {plan.badge && (
              <span className={styles.planBadge}>{plan.badge}</span>
            )}
            <h2 className={styles.planName}>{plan.name}</h2>
            <p className={styles.planDesc}>{plan.description}</p>

            <div className={styles.planPrice}>
              <span className={styles.planPriceAmount}>{plan.price}</span>
              <span className={styles.planPriceUnit}>{plan.unit}</span>
            </div>

            <ul className={styles.planFeatures}>
              {plan.features.map((f) => (
                <li key={f} className={styles.planFeature}>
                  <Check size={14} className={styles.planFeatureIcon} aria-hidden />
                  {f}
                </li>
              ))}
            </ul>

            <Link
              href={plan.ctaHref}
              className={[
                styles.planCta,
                plan.variant === 'featured' ? styles.planCtaFeatured : '',
                plan.variant === 'premium' ? styles.planCtaPremium : '',
                plan.variant === 'default' ? styles.planCtaDefault : '',
              ].join(' ')}
            >
              {plan.cta}
            </Link>
          </div>
        ))}
      </div>

      <section className={styles.comparison} aria-label="Plan karşılaştırması">
        <h2 className={styles.comparisonTitle}>Ne fark eder?</h2>
        <div className={styles.tableWrap}>
          <table className={styles.comparisonTable}>
            <thead>
              <tr>
                <th scope="col">Özellik</th>
                <th scope="col">Free</th>
                <th scope="col">Pro</th>
                <th scope="col" className={styles.thPremium}>Pro+</th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.feature}>
                  <td>{row.feature}</td>
                  <td><CellIcon value={row.free} /></td>
                  <td><CellIcon value={row.pro} /></td>
                  <td><CellIcon value={row.proPlus} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={styles.miniFaq} aria-label="Sık sorulan sorular">
        <h2 className={styles.miniFaqTitle}>Sık sorulan sorular</h2>
        <div className={styles.miniFaqList}>
          {MINI_FAQ.map((item) => (
            <details key={item.q} className={styles.miniFaqItem}>
              <summary className={styles.miniFaqQ}>
                {item.q}
                <ChevronDown size={16} className={styles.miniFaqChevron} aria-hidden />
              </summary>
              <p className={styles.miniFaqA}>{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <p className={styles.note}>
        Tüm planlar KDV dahildir. İstediğin zaman iptal edebilirsin.{' '}
        <Link href="/privacy" className={styles.noteLink}>
          Gizlilik ve veri politikası
        </Link>{' '}·{' '}
        <Link href="/faq" className={styles.noteLink}>
          Tüm SSS
        </Link>
      </p>
    </main>
  )
}
```

- [ ] **Adım 4: `pricing.module.css`'i 3 kart + mini FAQ stilleriyle güncelle**

Mevcut dosyanın tamamını şununla değiştir:

```css
/* ═══════════════════════════════════════════
   Pricing — Rosso Design System
   Dark premium, bento cards, amber accent
   ═══════════════════════════════════════════ */

.wrapper {
  min-height: 100vh;
  background: var(--color-bg);
}

/* ─── Hero ─── */
.hero {
  max-width: 900px;
  margin: 0 auto;
  padding: clamp(var(--space-16), 12vw, 9rem) var(--space-6) var(--space-14);
  text-align: center;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-family: var(--font-geist-mono);
  font-size: 0.65rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--color-accent);
  margin-bottom: var(--space-5);
}

.eyebrow::before,
.eyebrow::after {
  content: '';
  display: block;
  width: 18px;
  height: 1px;
  background: var(--color-accent);
  opacity: 0.6;
}

.title {
  font-size: clamp(2rem, 5.5vw, 3.6rem);
  font-weight: 800;
  letter-spacing: -0.04em;
  line-height: 1.05;
  color: var(--color-text-primary);
  margin: 0 0 var(--space-5);
}

.lead {
  font-size: clamp(var(--text-base), 1.6vw, var(--text-lg));
  color: var(--color-text-secondary);
  line-height: 1.65;
  max-width: 50ch;
  margin: 0 auto;
}

/* ─── Plan Grid ─── */
.planGrid {
  max-width: 1040px;
  margin: 0 auto var(--space-16);
  padding: 0 var(--space-6);
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: var(--space-4);
  align-items: stretch;
}

/* ─── Plan Card ─── */
.planCard {
  display: flex;
  flex-direction: column;
  border-radius: 16px;
  border: 1px solid var(--color-border);
  background: var(--color-bg-elevated);
  padding: var(--space-8);
  transition: border-color 250ms ease, transform 250ms ease;
  position: relative;
  overflow: hidden;
}

@media (prefers-reduced-motion: no-preference) {
  .planCard:hover {
    transform: translateY(-2px);
  }
}

/* Pro — önerilen */
.planCardFeatured {
  border-color: var(--color-accent);
  background: linear-gradient(
    160deg,
    rgba(245, 158, 11, 0.07) 0%,
    var(--color-bg-elevated) 60%
  );
}

.planCardFeatured::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 16px;
  padding: 1px;
  background: linear-gradient(160deg, rgba(245, 158, 11, 0.4), transparent 50%);
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  pointer-events: none;
}

/* Pro+ — premium */
.planCardPremium {
  border-color: rgba(139, 92, 246, 0.3);
  background: linear-gradient(
    160deg,
    rgba(139, 92, 246, 0.06) 0%,
    var(--color-bg-elevated) 60%
  );
}

/* Badge */
.planBadge {
  display: inline-block;
  font-family: var(--font-geist-mono);
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--color-accent-fg);
  background: var(--color-accent);
  padding: 3px 10px;
  border-radius: 999px;
  margin-bottom: var(--space-5);
  width: fit-content;
}

.planName {
  font-size: var(--text-xl);
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--color-text-primary);
  margin: 0 0 var(--space-2);
}

.planDesc {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: 1.5;
  margin: 0 0 var(--space-7);
}

/* Price */
.planPrice {
  display: flex;
  align-items: baseline;
  gap: var(--space-1);
  margin-bottom: var(--space-7);
  padding-bottom: var(--space-7);
  border-bottom: 1px solid var(--color-border);
}

.planPriceAmount {
  font-size: 2.6rem;
  font-weight: 800;
  letter-spacing: -0.05em;
  color: var(--color-text-primary);
  line-height: 1;
}

.planPriceUnit {
  font-size: var(--text-sm);
  color: var(--color-text-tertiary);
  font-weight: 500;
}

/* Features */
.planFeatures {
  list-style: none;
  margin: 0 0 auto;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.planFeature {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: 1.4;
}

.planFeatureIcon {
  flex-shrink: 0;
  margin-top: 1px;
  color: var(--color-accent);
}

/* CTA */
.planCta {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 12px var(--space-6);
  border-radius: 10px;
  font-size: var(--text-sm);
  font-weight: 600;
  letter-spacing: 0.01em;
  text-decoration: none;
  cursor: pointer;
  transition: all 200ms ease;
  margin-top: var(--space-8);
}

.planCtaFeatured {
  background: var(--color-accent);
  color: var(--color-accent-fg);
  border: none;
}

.planCtaFeatured:hover {
  background: var(--color-accent-hover);
  transform: translateY(-1px);
}

.planCtaDefault {
  background: transparent;
  color: var(--color-text-primary);
  border: 1.5px solid var(--color-border-strong);
}

.planCtaDefault:hover {
  border-color: var(--color-text-tertiary);
  background: var(--color-bg-sunken);
}

.planCtaPremium {
  background: transparent;
  color: var(--color-text-primary);
  border: 1.5px solid rgba(139, 92, 246, 0.4);
}

.planCtaPremium:hover {
  border-color: rgba(139, 92, 246, 0.7);
  background: rgba(139, 92, 246, 0.06);
}

/* ─── Comparison ─── */
.comparison {
  max-width: 1040px;
  margin: 0 auto var(--space-16);
  padding: 0 var(--space-6);
}

.comparisonTitle {
  font-size: var(--text-xl);
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--color-text-primary);
  margin: 0 0 var(--space-6);
}

.tableWrap {
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  border-radius: 12px;
  border: 1px solid var(--color-border);
}

.comparisonTable {
  width: 100%;
  border-collapse: collapse;
  min-width: 480px;
}

.comparisonTable thead th {
  padding: var(--space-4) var(--space-6);
  text-align: left;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--color-text-secondary);
  background: var(--color-bg-elevated);
  border-bottom: 1px solid var(--color-border);
}

.comparisonTable thead th:not(:first-child) {
  text-align: center;
}

.thPremium {
  color: rgba(139, 92, 246, 0.85) !important;
}

.comparisonTable tbody tr {
  border-bottom: 1px solid var(--color-border);
  transition: background 150ms ease;
}

.comparisonTable tbody tr:last-child {
  border-bottom: none;
}

.comparisonTable tbody tr:hover {
  background: var(--color-bg-elevated);
}

.comparisonTable tbody td {
  padding: var(--space-4) var(--space-6);
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
}

.comparisonTable tbody td:not(:first-child) {
  text-align: center;
}

.checkIcon {
  color: var(--color-accent);
  display: inline-flex;
}

.dashIcon {
  color: var(--color-text-tertiary);
  display: inline-flex;
  opacity: 0.4;
}

.cellText {
  font-family: var(--font-geist-mono);
  font-size: 0.75rem;
}

/* ─── Mini FAQ ─── */
.miniFaq {
  max-width: 760px;
  margin: 0 auto var(--space-16);
  padding: 0 var(--space-6);
}

.miniFaqTitle {
  font-size: var(--text-xl);
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--color-text-primary);
  margin: 0 0 var(--space-6);
}

.miniFaqList {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--color-border);
  border-radius: 12px;
  overflow: hidden;
}

.miniFaqItem {
  border-bottom: 1px solid var(--color-border);
}

.miniFaqItem:last-child {
  border-bottom: none;
}

.miniFaqItem[open] .miniFaqChevron {
  transform: rotate(180deg);
}

.miniFaqQ {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-5) var(--space-6);
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--color-text-primary);
  cursor: pointer;
  list-style: none;
  transition: background 150ms ease;
}

.miniFaqQ::-webkit-details-marker {
  display: none;
}

.miniFaqQ:hover {
  background: var(--color-bg-elevated);
}

.miniFaqChevron {
  flex-shrink: 0;
  color: var(--color-text-tertiary);
  transition: transform 200ms ease;
}

@media (prefers-reduced-motion: reduce) {
  .miniFaqChevron {
    transition: none;
  }
}

.miniFaqA {
  padding: 0 var(--space-6) var(--space-5);
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: 1.65;
  margin: 0;
}

/* ─── Footer note ─── */
.note {
  max-width: 1040px;
  margin: 0 auto var(--space-20);
  padding: 0 var(--space-6);
  text-align: center;
  font-size: var(--text-sm);
  color: var(--color-text-tertiary);
  line-height: 1.6;
}

.noteLink {
  color: var(--color-text-secondary);
  text-decoration: underline;
  text-underline-offset: 3px;
  transition: color 200ms ease;
}

.noteLink:hover {
  color: var(--color-accent);
}

/* ─── Mobile ─── */
@media (max-width: 820px) {
  .planGrid {
    grid-template-columns: 1fr;
    max-width: 480px;
  }
}

@media (max-width: 640px) {
  .comparisonTable thead th,
  .comparisonTable tbody td {
    padding: var(--space-3) var(--space-4);
    font-size: var(--text-xs);
  }

  .miniFaqQ {
    padding: var(--space-4) var(--space-5);
  }

  .miniFaqA {
    padding: 0 var(--space-5) var(--space-4);
  }
}
```

- [ ] **Adım 5: Lint + type-check çalıştır**

```bash
npm run lint && npm run type-check
```

Beklenen: 0 hata. Hata çıkarsa düzelt.

- [ ] **Adım 6: Commit**

```bash
git add src/app/(marketing)/pricing/page.tsx src/app/(marketing)/pricing/pricing.module.css src/components/marketing/pricing-card.tsx
git commit -m "feat: pricing sayfası 3 plana (Free/Pro/Pro+) genişletildi"
```

---

## Task 2: Navigation — Hakkında ve SSS Linkleri

**Files:**
- Modify: `src/components/marketing/marketing-nav.tsx`

**Interfaces:**
- Consumes: mevcut `styles.navLink`, `styles.navLinkHideMobile` CSS sınıfları
- Produces: `/about` ve `/faq` route'larına çalışan linkler

- [ ] **Adım 1: `marketing-nav.tsx`'e iki link ekle**

```tsx
// src/components/marketing/marketing-nav.tsx
import Link from 'next/link'
import { cn } from '@/lib/cn'
import styles from '@/app/(marketing)/marketing.module.css'

export function MarketingNav() {
  return (
    <nav className={styles.nav} aria-label="Site menüsü">
      <Link href="/" className={styles.brand}>
        <span className={styles.brandMark} aria-hidden>
          <span className={styles.brandDot} />
        </span>
        ROSSO
      </Link>
      <div className={styles.navLinks}>
        <Link href="/pricing" className={cn(styles.navLink, styles.navLinkHideMobile)}>
          Fiyatlandırma
        </Link>
        <Link href="/about" className={cn(styles.navLink, styles.navLinkHideMobile)}>
          Hakkında
        </Link>
        <Link href="/blog" className={cn(styles.navLink, styles.navLinkHideMobile)}>
          Blog
        </Link>
        <Link href="/faq" className={cn(styles.navLink, styles.navLinkHideMobile)}>
          SSS
        </Link>
        <Link href="/login" className={styles.navLink}>
          Giriş yap
        </Link>
        <Link href="/register" className={styles.navCta}>
          Ücretsiz başla
        </Link>
      </div>
    </nav>
  )
}
```

- [ ] **Adım 2: Lint + type-check**

```bash
npm run lint && npm run type-check
```

Beklenen: 0 hata.

- [ ] **Adım 3: Commit**

```bash
git add src/components/marketing/marketing-nav.tsx
git commit -m "feat: nav'a Hakkında ve SSS linkleri eklendi"
```

---

## Task 3: About Sayfası

**Files:**
- Create: `src/app/(marketing)/about/page.tsx`
- Create: `src/app/(marketing)/about/about.module.css`

**Interfaces:**
- Consumes: `(marketing)/layout.tsx` — nav/footer otomatik gelir
- Produces: `/about` route'u

- [ ] **Adım 1: `about/page.tsx` oluştur**

```tsx
// src/app/(marketing)/about/page.tsx
import type { Metadata } from 'next'
import Link from 'next/link'
import styles from './about.module.css'

export const metadata: Metadata = {
  title: 'Hakkında — Rosso',
  description: 'Müzikal kimliğini keşfet, platformlar arasında özgürce geç, aynı müziği seven insanlarla buluş.',
}

const PILLARS = [
  {
    label: 'Kimlik',
    text: 'Dinleme verilerin seni anlatır. Biz bunu görünür kılarız.',
  },
  {
    label: 'Keşif',
    text: 'Müzikal yolculuğunun zaman içinde nasıl evrildiğini izle.',
  },
  {
    label: 'Geçiş',
    text: "Playlist'lerin sana ait, platforma değil.",
  },
  {
    label: 'Bağlantı',
    text: 'Aynı müzikal dili konuşan insanları bul.',
  },
] as const

const VALUES = [
  {
    label: 'Sadelik',
    text: 'Veri karmaşık, arayüz sade olmalı. Her özellik bu ilkeyle test edilir.',
  },
  {
    label: 'Şeffaflık',
    text: 'Verilerini nasıl kullandığımızı açıkça gösteririz. Sürpriz yok.',
  },
  {
    label: 'Müziğe Saygı',
    text: 'Her karar, dinleme deneyimini ve müzikal kimliğini merkeze alır.',
  },
] as const

export default function AboutPage() {
  return (
    <main className={styles.wrapper}>
      {/* Hero */}
      <header className={styles.hero}>
        <div className={styles.eyebrow}>Hakkında</div>
        <h1 className={styles.title}>
          Müziğin seni nasıl<br />tanımladığını bilmek istedik.
        </h1>
        <p className={styles.lead}>
          Rosso, müzikal kimliğini keşfetmen, platformlar arasında özgürce
          hareket etmen ve aynı müzik dilini konuşan insanlarla buluşman
          için kuruldu.
        </p>
      </header>

      {/* Origin Story */}
      <section className={styles.story} aria-label="Nasıl başladı">
        <div className={styles.storyInner}>
          <div className={styles.storyLabel}>Nasıl başladı</div>
          <div className={styles.storyText}>
            <p>
              Spotify Wrapped her yıl çıktığında herkes paylaşıyor, herkes
              merak ediyor — ama bir hafta sonra unutuluyor. Yıllarca biriktirdiğin
              dinleme verisi tek bir ekrana sıkıştırılıyor; asıl hikaye, o verilerin
              ardındaki müzikal yolculuk kaybolup gidiyor.
            </p>
            <p>
              Bir platformdan diğerine geçmek istediğinde ise gerçek sorun başlıyor.
              Yıllarca biriktirdiğin playlist'ler taşınamıyor, her geçişte sıfırdan
              başlamak zorunda kalıyorsun. Müziğin sana ait olması gerekirken
              platforma kilitlenmiş gibi hissediyorsun.
            </p>
            <p>
              Üçüncü sorun daha sessiz ama bir o kadar gerçek: aynı müziği
              seven insanlar birbirini hiç bulamıyor. Müzik zevki kişiliğin
              en dürüst yansıması — ama bunu paylaşabileceğin bir zemin yok.
              Rosso bu üç soruna birlikte cevap vermek için kuruldu.
            </p>
          </div>
        </div>
      </section>

      {/* Mission Pillars */}
      <section className={styles.pillars} aria-label="Misyonumuz">
        <div className={styles.pillarsInner}>
          <div className={styles.sectionLabel}>Misyon</div>
          <h2 className={styles.sectionTitle}>Dört sütun, tek platform.</h2>
          <div className={styles.pillarGrid}>
            {PILLARS.map((p, i) => (
              <div key={p.label} className={styles.pillarCard}>
                <span className={styles.pillarIndex}>0{i + 1}</span>
                <h3 className={styles.pillarLabel}>{p.label}</h3>
                <p className={styles.pillarText}>{p.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Values */}
      <section className={styles.values} aria-label="Değerlerimiz">
        <div className={styles.valuesInner}>
          <div className={styles.sectionLabel}>Değerler</div>
          <h2 className={styles.sectionTitle}>Her karar bu üç ilkeyle test edilir.</h2>
          <div className={styles.valueList}>
            {VALUES.map((v) => (
              <div key={v.label} className={styles.valueItem}>
                <h3 className={styles.valueLabel}>{v.label}</h3>
                <p className={styles.valueText}>{v.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className={styles.cta} aria-label="Başla">
        <div className={styles.ctaInner}>
          <h2 className={styles.ctaTitle}>Müzikal yolculuğuna başla.</h2>
          <p className={styles.ctaText}>
            Ücretsiz hesap oluştur, Spotify'ı bağla, dinleme geçmişini keşfet.
          </p>
          <Link href="/register" className={styles.ctaButton}>
            Ücretsiz başla
          </Link>
        </div>
      </section>
    </main>
  )
}
```

- [ ] **Adım 2: `about/about.module.css` oluştur**

```css
/* ═══════════════════════════════════════════
   About — Rosso Design System
   ═══════════════════════════════════════════ */

.wrapper {
  min-height: 100vh;
  background: var(--color-bg);
}

/* ─── Hero ─── */
.hero {
  max-width: 900px;
  margin: 0 auto;
  padding: clamp(var(--space-16), 12vw, 9rem) var(--space-6) var(--space-20);
  text-align: center;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-family: var(--font-geist-mono);
  font-size: 0.65rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--color-accent);
  margin-bottom: var(--space-5);
}

.eyebrow::before,
.eyebrow::after {
  content: '';
  display: block;
  width: 18px;
  height: 1px;
  background: var(--color-accent);
  opacity: 0.6;
}

.title {
  font-size: clamp(2.2rem, 6vw, 4rem);
  font-weight: 800;
  letter-spacing: -0.04em;
  line-height: 1.05;
  color: var(--color-text-primary);
  margin: 0 0 var(--space-6);
}

.lead {
  font-size: clamp(var(--text-base), 1.6vw, var(--text-lg));
  color: var(--color-text-secondary);
  line-height: 1.7;
  max-width: 55ch;
  margin: 0 auto;
}

/* ─── Story ─── */
.story {
  border-top: 1px solid var(--color-border);
  padding: var(--space-20) 0;
}

.storyInner {
  max-width: 900px;
  margin: 0 auto;
  padding: 0 var(--space-6);
  display: grid;
  grid-template-columns: 200px 1fr;
  gap: var(--space-16);
  align-items: start;
}

.storyLabel {
  font-family: var(--font-geist-mono);
  font-size: 0.65rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--color-text-tertiary);
  padding-top: 4px;
}

.storyText {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.storyText p {
  font-size: clamp(var(--text-base), 1.4vw, var(--text-lg));
  color: var(--color-text-secondary);
  line-height: 1.75;
  margin: 0;
}

.storyText p:first-child {
  color: var(--color-text-primary);
  font-weight: 500;
}

/* ─── Pillars ─── */
.pillars {
  border-top: 1px solid var(--color-border);
  padding: var(--space-20) 0;
  background: var(--color-bg-elevated);
}

.pillarsInner {
  max-width: 1040px;
  margin: 0 auto;
  padding: 0 var(--space-6);
}

.sectionLabel {
  font-family: var(--font-geist-mono);
  font-size: 0.65rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--color-text-tertiary);
  margin-bottom: var(--space-4);
}

.sectionTitle {
  font-size: clamp(1.5rem, 3vw, 2.4rem);
  font-weight: 700;
  letter-spacing: -0.03em;
  color: var(--color-text-primary);
  margin: 0 0 var(--space-10);
}

.pillarGrid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--space-4);
}

.pillarCard {
  border: 1px solid var(--color-border);
  border-radius: 14px;
  padding: var(--space-7);
  background: var(--color-bg);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.pillarIndex {
  font-family: var(--font-geist-mono);
  font-size: 0.65rem;
  font-weight: 700;
  color: var(--color-accent);
  letter-spacing: 0.08em;
}

.pillarLabel {
  font-size: var(--text-lg);
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--color-text-primary);
  margin: 0;
}

.pillarText {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: 1.6;
  margin: 0;
}

/* ─── Values ─── */
.values {
  border-top: 1px solid var(--color-border);
  padding: var(--space-20) 0;
}

.valuesInner {
  max-width: 900px;
  margin: 0 auto;
  padding: 0 var(--space-6);
}

.valueList {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--color-border);
  border-radius: 14px;
  overflow: hidden;
}

.valueItem {
  display: grid;
  grid-template-columns: 200px 1fr;
  gap: var(--space-8);
  padding: var(--space-7) var(--space-8);
  border-bottom: 1px solid var(--color-border);
  align-items: start;
  transition: background 150ms ease;
}

.valueItem:last-child {
  border-bottom: none;
}

.valueItem:hover {
  background: var(--color-bg-elevated);
}

.valueLabel {
  font-size: var(--text-base);
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--color-text-primary);
  margin: 0;
  padding-top: 2px;
}

.valueText {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: 1.65;
  margin: 0;
}

/* ─── CTA ─── */
.cta {
  border-top: 1px solid var(--color-border);
  padding: var(--space-24) 0;
}

.ctaInner {
  max-width: 600px;
  margin: 0 auto;
  padding: 0 var(--space-6);
  text-align: center;
}

.ctaTitle {
  font-size: clamp(1.8rem, 4vw, 3rem);
  font-weight: 800;
  letter-spacing: -0.04em;
  color: var(--color-text-primary);
  margin: 0 0 var(--space-4);
  line-height: 1.05;
}

.ctaText {
  font-size: var(--text-base);
  color: var(--color-text-secondary);
  line-height: 1.6;
  margin: 0 0 var(--space-8);
}

.ctaButton {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 14px var(--space-10);
  border-radius: 10px;
  font-size: var(--text-sm);
  font-weight: 600;
  letter-spacing: 0.01em;
  text-decoration: none;
  background: var(--color-accent);
  color: var(--color-accent-fg);
  transition: all 200ms ease;
}

.ctaButton:hover {
  background: var(--color-accent-hover);
  transform: translateY(-1px);
}

@media (prefers-reduced-motion: reduce) {
  .ctaButton:hover {
    transform: none;
  }
}

/* ─── Mobile ─── */
@media (max-width: 768px) {
  .storyInner {
    grid-template-columns: 1fr;
    gap: var(--space-6);
  }

  .pillarGrid {
    grid-template-columns: 1fr 1fr;
  }

  .valueItem {
    grid-template-columns: 1fr;
    gap: var(--space-2);
  }
}

@media (max-width: 640px) {
  .pillarGrid {
    grid-template-columns: 1fr;
  }

  .valueItem {
    padding: var(--space-5) var(--space-6);
  }
}
```

- [ ] **Adım 3: Lint + type-check**

```bash
npm run lint && npm run type-check
```

Beklenen: 0 hata.

- [ ] **Adım 4: Commit**

```bash
git add src/app/(marketing)/about/page.tsx src/app/(marketing)/about/about.module.css
git commit -m "feat: /about sayfası eklendi (origin story, pillars, değerler, CTA)"
```

---

## Task 4: FAQ Sayfası

**Files:**
- Create: `src/app/(marketing)/faq/page.tsx`
- Create: `src/app/(marketing)/faq/faq.module.css`

**Interfaces:**
- Consumes: `(marketing)/layout.tsx` — nav/footer otomatik gelir
- Produces: `/faq` route'u; `FAQItem` Client Component accordion açılır/kapanır

- [ ] **Adım 1: `faq/page.tsx` oluştur**

```tsx
// src/app/(marketing)/faq/page.tsx
'use client'

import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import styles from './faq.module.css'

// Metadata: bu sayfa 'use client' olduğu için metadata ayrı layout.tsx'e taşınamaz.
// next/head yerine doğrudan title meta tag kullan.
// NOT: Eğer metadata gerekiyorsa sayfayı server/client olarak split et (aşağıya bak).

const FAQ_CATEGORIES = [
  {
    id: 'baslangic',
    label: 'Başlarken',
    items: [
      {
        q: "Rosso'ya nasıl kaydolurum?",
        a: "rosso.app/register adresine giderek e-posta adresinle veya Spotify hesabınla kayıt olabilirsin. Kart bilgisi gerekmez.",
      },
      {
        q: 'Hangi platformları bağlayabilirim?',
        a: 'Şu an Spotify ve YouTube Music desteklenmektedir. Yakında Apple Music desteği de eklenecek.',
      },
      {
        q: 'Verilerimi yüklemek ne kadar sürer?',
        a: "İlk bağlantıda dinleme geçmişin arka planda işlenir. Veri miktarına göre birkaç dakika ile 30 dakika arasında sürebilir. Hazır olduğunda bildirim alırsın.",
      },
      {
        q: 'Free plan için kredi kartı gerekmez mi?',
        a: "Gerekmez. Free plan sonsuza kadar ücretsizdir ve hiçbir ödeme bilgisi istenmez.",
      },
    ],
  },
  {
    id: 'planlar',
    label: 'Planlar ve Ücretlendirme',
    items: [
      {
        q: 'Planlar arasındaki fark nedir?',
        a: "Free plan tek platform bağlantısı ve yıllık Recap sunar. Pro plan üç platform, aylık Recap, gelişmiş analitik ve gece senkronizasyonu ekler. Pro+ plan bunlara ek olarak eşleştirme motoruna erişim ve sosyal görünürlük özellikleri sağlar.",
      },
      {
        q: 'İstediğim zaman iptal edebilir miyim? Para iadesi var mı?',
        a: "Evet, istediğin zaman hesap ayarlarından planını iptal edebilirsin. Mevcut fatura dönemi sona erene kadar hizmet aktif kalır. İptal sonrası para iadesi yapılmamaktadır.",
      },
      {
        q: 'Planımı yükseltir veya düşürürsem ne olur?',
        a: "Yükseltme anında geçerli olur; kalan günler oranında fark hesaplanır. Düşürme bir sonraki fatura döneminde devreye girer, mevcut dönemde eski plan aktif kalır.",
      },
      {
        q: 'Fiyatlar KDV dahil mi?',
        a: "Evet, tüm fiyatlar Türkiye KDV'si dahildir. Gösterilen fiyatın üstüne ek ücret yansıtılmaz.",
      },
      {
        q: "Pro+ özellikleri ne zaman tam olarak aktif olacak?",
        a: "Eşleştirme motoru ve sosyal özellikler aşamalı olarak açılmaktadır. Pro+ kullanıcıları her yeni özellik açıldığında öncelikli bildirim alır ve erken erişimde yer alır.",
      },
    ],
  },
  {
    id: 'taşıma',
    label: 'Playlist Taşıma',
    items: [
      {
        q: 'Playlist taşıma tam olarak nasıl çalışır?',
        a: "Rosso, kaynak platformundaki playlist'ini okur, her şarkıyı hedef platformda arar ve eşleşen şarkılarla yeni bir playlist oluşturur. İşlem tamamen otomatiktir.",
      },
      {
        q: 'Free planda aylık 3 taşıma limiti nasıl sayılır?',
        a: "Her başarıyla tamamlanan taşıma işlemi 1 hak kullanır. Başarısız veya iptal edilen taşımalar sayılmaz. Limit her ay başında sıfırlanır.",
      },
      {
        q: 'Hangi platformlar arası taşıma desteklenir?',
        a: "Spotify → YouTube Music ve YouTube Music → Spotify yönleri desteklenmektedir. Diğer platform kombinasyonları yakında eklenecek.",
      },
      {
        q: "Taşınan playlist'lerimde ne kaybolabilir?",
        a: "Şarkı adı, sanatçı ve albüm bilgisiyle eşleşme yapılır. Hedef platformda bulunmayan şarkılar (bölgesel kısıtlama, katalog farkı vb.) atlanır; taşıma sonunda atlanan şarkıların listesi gösterilir.",
      },
    ],
  },
  {
    id: 'gizlilik',
    label: 'Veri ve Gizlilik',
    items: [
      {
        q: 'Dinleme verilerim kimlerle paylaşılır?',
        a: "Verileriniz üçüncü taraflarla satılmaz veya paylaşılmaz. Platform bağlantıları yalnızca kendi hesabına erişim için kullanılır. Detaylar için gizlilik politikamıza bakabilirsin.",
      },
      {
        q: 'Hesabımı silersem verilerim ne olur?',
        a: "Hesap silme işlemi onaylandıktan sonra tüm kişisel verin 30 gün içinde kalıcı olarak silinir. Bu süre içinde hesabını geri açabilirsin.",
      },
      {
        q: 'Spotify/YouTube Music izinlerini nasıl iptal edebilirim?',
        a: "Rosso hesap ayarlarından platform bağlantısını kaldırabilirsin. Ek güvence için ilgili platformun kendi uygulama izinleri sayfasından da erişimi iptal edebilirsin.",
      },
      {
        q: 'Verilerimi dışa aktarabilir miyim?',
        a: "Evet. Hesap ayarlarından verilerinin JSON formatında bir kopyasını talep edebilirsin. Hazırlanması birkaç saat sürebilir.",
      },
    ],
  },
  {
    id: 'eslesme',
    label: 'Eşleştirme',
    items: [
      {
        q: 'Eşleştirme motoru nasıl çalışır?',
        a: "Dinleme geçmişin ve müzikal tercihlerin analiz edilerek bir müzikal profil oluşturulur. Bu profil diğer Pro+ kullanıcılarıyla karşılaştırılarak uyum skoru hesaplanır. Algoritma tür, sanatçı ve dinleme alışkanlıklarını dikkate alır.",
      },
      {
        q: 'Profilim kimler tarafından görülebilir?',
        a: "Eşleştirme profilin yalnızca Pro+ üyelerine, gizlilik ayarlarına göre görünür. İstersen profilini tamamen gizleyebilirsin.",
      },
      {
        q: 'Eşleşmek istemiyorsam ne yapabilirim?',
        a: "Hesap ayarlarından eşleştirme özelliğini istediğin zaman kapatabilirsin. Kapatıldığında profilin diğer kullanıcılara görünmez.",
      },
    ],
  },
  {
    id: 'teknik',
    label: 'Teknik Sorunlar',
    items: [
      {
        q: 'Senkronizasyon çalışmıyor, ne yapmalıyım?',
        a: "Önce platform bağlantını hesap ayarlarından yenilemeni öneririz (bağlantıyı kopar, yeniden bağla). Sorun devam ederse destek@rosso.app adresine ulaşabilirsin.",
      },
      {
        q: 'Platform bağlantım koptu, nasıl yeniden bağlarım?',
        a: "Hesap ayarları → Bağlı platformlar bölümüne git. Kopuk bağlantı sarı uyarıyla işaretlenmiş olur. 'Yeniden bağla' butonuna tıklayıp platform iznini onayla.",
      },
      {
        q: "Recap'im yüklenmiyor veya eksik görünüyor.",
        a: "Recap oluşturma işlemi veri miktarına göre zaman alabilir. Sayfayı yenile ve birkaç dakika bekle. Sorun 24 saat içinde çözülmezse destek hattına bildir.",
      },
      {
        q: 'Bir hata bildirmek istiyorum, nasıl iletişime geçebilirim?',
        a: "destek@rosso.app adresine e-posta gönderebilir ya da uygulama içi 'Geri bildirim gönder' seçeneğini kullanabilirsin. Ekibimiz en kısa sürede dönüş yapar.",
      },
    ],
  },
] as const

type FAQItem = { q: string; a: string }

function FAQAccordion({ item }: { item: FAQItem }) {
  const [open, setOpen] = useState(false)
  const id = `faq-${item.q.slice(0, 20).replace(/\s/g, '-')}`

  return (
    <div className={styles.item}>
      <button
        className={styles.question}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
      >
        {item.q}
        <ChevronDown
          size={16}
          className={[styles.chevron, open ? styles.chevronOpen : ''].join(' ')}
          aria-hidden
        />
      </button>
      <div
        id={id}
        role="region"
        className={[styles.answer, open ? styles.answerOpen : ''].join(' ')}
      >
        <p className={styles.answerText}>{item.a}</p>
      </div>
    </div>
  )
}

export default function FAQPage() {
  return (
    <main className={styles.wrapper}>
      <header className={styles.hero}>
        <div className={styles.eyebrow}>SSS</div>
        <h1 className={styles.title}>Sık sorulan sorular</h1>
        <p className={styles.lead}>
          Aradığını bulamazsan{' '}
          <a href="mailto:destek@rosso.app" className={styles.leadLink}>
            destek@rosso.app
          </a>{' '}
          adresine yazabilirsin.
        </p>
      </header>

      <div className={styles.content}>
        <nav className={styles.categoryNav} aria-label="FAQ kategorileri">
          {FAQ_CATEGORIES.map((cat) => (
            <a key={cat.id} href={`#${cat.id}`} className={styles.categoryChip}>
              {cat.label}
            </a>
          ))}
        </nav>

        <div className={styles.faqList}>
          {FAQ_CATEGORIES.map((cat) => (
            <section key={cat.id} id={cat.id} className={styles.category}>
              <h2 className={styles.categoryTitle}>{cat.label}</h2>
              <div className={styles.itemList}>
                {cat.items.map((item) => (
                  <FAQAccordion key={item.q} item={item} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  )
}
```

**NOT:** `page.tsx` `'use client'` direktifi kullandığı için `export const metadata` çalışmaz. Sayfanın `<head>` title'ı `layout.tsx` üzerinden veya ayrı bir server wrapper ile sağlanabilir. Bu task kapsamında `metadata` ihmal edilir; gerekirse ilerleyen fazda server/client split yapılır.

- [ ] **Adım 2: `faq/faq.module.css` oluştur**

```css
/* ═══════════════════════════════════════════
   FAQ — Rosso Design System
   ═══════════════════════════════════════════ */

.wrapper {
  min-height: 100vh;
  background: var(--color-bg);
}

/* ─── Hero ─── */
.hero {
  max-width: 900px;
  margin: 0 auto;
  padding: clamp(var(--space-16), 12vw, 9rem) var(--space-6) var(--space-14);
  text-align: center;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-family: var(--font-geist-mono);
  font-size: 0.65rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--color-accent);
  margin-bottom: var(--space-5);
}

.eyebrow::before,
.eyebrow::after {
  content: '';
  display: block;
  width: 18px;
  height: 1px;
  background: var(--color-accent);
  opacity: 0.6;
}

.title {
  font-size: clamp(2.2rem, 6vw, 4rem);
  font-weight: 800;
  letter-spacing: -0.04em;
  line-height: 1.05;
  color: var(--color-text-primary);
  margin: 0 0 var(--space-5);
}

.lead {
  font-size: var(--text-base);
  color: var(--color-text-secondary);
  line-height: 1.65;
  margin: 0;
}

.leadLink {
  color: var(--color-accent);
  text-decoration: underline;
  text-underline-offset: 3px;
}

/* ─── Content Layout ─── */
.content {
  max-width: 900px;
  margin: 0 auto;
  padding: 0 var(--space-6) var(--space-24);
}

/* ─── Category Nav ─── */
.categoryNav {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-bottom: var(--space-12);
}

.categoryChip {
  display: inline-block;
  font-family: var(--font-geist-mono);
  font-size: 0.65rem;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  text-decoration: none;
  color: var(--color-text-secondary);
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border);
  padding: 6px 14px;
  border-radius: 999px;
  transition: all 150ms ease;
}

.categoryChip:hover {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

/* ─── FAQ List ─── */
.faqList {
  display: flex;
  flex-direction: column;
  gap: var(--space-14);
}

/* ─── Category ─── */
.category {
  scroll-margin-top: 80px;
}

.categoryTitle {
  font-size: var(--text-base);
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--color-text-primary);
  margin: 0 0 var(--space-4);
  padding-bottom: var(--space-4);
  border-bottom: 1px solid var(--color-border);
}

.itemList {
  border: 1px solid var(--color-border);
  border-radius: 12px;
  overflow: hidden;
}

/* ─── Accordion Item ─── */
.item {
  border-bottom: 1px solid var(--color-border);
}

.item:last-child {
  border-bottom: none;
}

.question {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-5) var(--space-6);
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--color-text-primary);
  background: transparent;
  border: none;
  cursor: pointer;
  text-align: left;
  transition: background 150ms ease;
}

.question:hover {
  background: var(--color-bg-elevated);
}

.chevron {
  flex-shrink: 0;
  color: var(--color-text-tertiary);
  transition: transform 220ms ease;
}

.chevronOpen {
  transform: rotate(180deg);
}

@media (prefers-reduced-motion: reduce) {
  .chevron {
    transition: none;
  }
}

/* Accordion answer — max-height animasyonu */
.answer {
  max-height: 0;
  overflow: hidden;
  transition: max-height 250ms ease;
}

.answerOpen {
  max-height: 400px;
}

@media (prefers-reduced-motion: reduce) {
  .answer {
    transition: none;
  }
}

.answerText {
  padding: 0 var(--space-6) var(--space-5);
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: 1.7;
  margin: 0;
}

/* ─── Mobile ─── */
@media (max-width: 640px) {
  .categoryNav {
    overflow-x: auto;
    flex-wrap: nowrap;
    padding-bottom: var(--space-1);
    -webkit-overflow-scrolling: touch;
  }

  .categoryChip {
    flex-shrink: 0;
  }

  .question {
    padding: var(--space-4) var(--space-5);
  }

  .answerText {
    padding: 0 var(--space-5) var(--space-4);
  }
}
```

- [ ] **Adım 3: Lint + type-check**

```bash
npm run lint && npm run type-check
```

Beklenen: 0 hata.

- [ ] **Adım 4: Commit**

```bash
git add src/app/(marketing)/faq/page.tsx src/app/(marketing)/faq/faq.module.css
git commit -m "feat: /faq sayfası eklendi (6 kategori, 24 soru, accordion)"
```

---

## Task 5: Son Doğrulama

- [ ] **Adım 1: Build al**

```bash
npm run build
```

Beklenen: Build başarılı, 0 hata. Oluşan route'lar listesinde `/pricing`, `/about`, `/faq` görünmeli.

- [ ] **Adım 2: Dev sunucusunda elle test**

```bash
npm run dev
```

Kontrol listesi:
- `/pricing` — 3 kart render oluyor, karşılaştırma tablosunda 4 sütun var, mini FAQ açılır/kapanır
- `/about` — hero, story, 4 pillar kart, 3 value satırı, CTA butonu çalışıyor
- `/faq` — 6 kategori anchor çalışıyor, her accordion açılır/kapanır
- Nav'da "Hakkında" ve "SSS" linkleri görünüyor, doğru sayfalara yönlendiriyor
- Mobil 375px genişlikte layout bozulmuyor

- [ ] **Adım 3: Final commit (gerekirse)**

```bash
git add -A
git commit -m "chore: marketing sayfaları final doğrulama"
```
