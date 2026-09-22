import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { MarketingAtmosphere } from '@/components/marketing/MarketingAtmosphere'
import { POSTS, readingMinutes, formatPostDate } from './posts'
import styles from './blog.module.css'

const sortedPosts = [...POSTS].sort((a, b) => b.date.localeCompare(a.date))
const [featured, ...rest] = sortedPosts

export const metadata: Metadata = {
  title: 'Notlar',
  description: 'Müzik verisi, platform taşıma ve gizlilik üzerine notlar.',
  alternates: { canonical: '/blog' },
}

export default function BlogPage() {
  return (
    <main className={`mkt-page ${styles.wrapper}`}>
      <MarketingAtmosphere />
      <header className={styles.hero}>
        <div className={styles.heroLeft}>
          <span className="mkt-eyebrow">Blog</span>
          <h1 className={styles.title}>Notlar</h1>
          <p className={styles.lead}>
            Müzik verisi, platformlar arası taşıma ve gizlilik. Kararlarımızın
            arka planı.
          </p>
        </div>
        <div className={styles.heroMeta} aria-hidden="true">
          <span className={styles.heroCount}>
            {String(sortedPosts.length).padStart(2, '0')}
          </span>
          <span className={styles.heroCountLabel}>yazı</span>
        </div>
      </header>

      {featured && (
        <section className={styles.featuredSection} aria-label="Öne çıkan yazı">
          <Link href={`/blog/${featured.slug}`} className={styles.featured}>
            <div className={styles.featuredMeta}>
              <span className={styles.topicTag}>{featured.topic}</span>
              <span className={styles.metaDot} aria-hidden="true" />
              <span className={styles.metaText}>{formatPostDate(featured.date)}</span>
              <span className={styles.metaDot} aria-hidden="true" />
              <span className={styles.metaText}>{readingMinutes(featured)} dk okuma</span>
            </div>
            <h2 className={styles.featuredTitle}>{featured.title}</h2>
            <p className={styles.featuredExcerpt}>{featured.excerpt}</p>
            <span className={styles.featuredCue}>
              Yazıyı oku
              <ArrowRight size={16} aria-hidden="true" />
            </span>
          </Link>
        </section>
      )}

      {rest.length > 0 && (
        <section className={styles.list} aria-label="Tüm yazılar">
          <div className={styles.listHeader}>
            <span className={styles.listHeaderLabel}>Arşiv</span>
            <span className={styles.listHeaderRule} aria-hidden="true" />
          </div>
          <ul className={styles.entries}>
            {rest.map((post, i) => (
              <li key={post.slug}>
                <Link href={`/blog/${post.slug}`} className={styles.entry}>
                  <span className={styles.entryIndex} aria-hidden="true">
                    {String(rest.length - i).padStart(2, '0')}
                  </span>
                  <div className={styles.entryBody}>
                    <div className={styles.entryMeta}>
                      <span className={styles.topicTag}>{post.topic}</span>
                      <span className={styles.metaDot} aria-hidden="true" />
                      <span className={styles.metaText}>{formatPostDate(post.date)}</span>
                      <span className={styles.metaDot} aria-hidden="true" />
                      <span className={styles.metaText}>{readingMinutes(post)} dk</span>
                    </div>
                    <h3 className={styles.entryTitle}>{post.title}</h3>
                    <p className={styles.entryExcerpt}>{post.excerpt}</p>
                  </div>
                  <ArrowUpRight size={18} className={styles.entryArrow} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={`mkt-cta-band ${styles.ctaBand}`} aria-label="Kayıt ol">
        <div className="mkt-cta-band__glow" aria-hidden />
        <div className="mkt-cta-band__vignette" aria-hidden />
        <div className={`mkt-cta-band__inner ${styles.ctaBandInner}`}>
          <p className="mkt-cta-band__epilogue" aria-hidden>
            Son
          </p>
          <h2 className="mkt-cta-band__title">Geçmişini keşfet</h2>
          <p className="mkt-cta-band__sub">
            Rosso alfa aşamasında. Bağlan, kütüphaneni taşı, dinleme
            geçmişine yeniden bak.
          </p>
          <Link href="/register" className="mkt-btn-primary">
            Geçmişini keşfet
            <ArrowRight size={18} aria-hidden />
          </Link>
        </div>
      </section>
    </main>
  )
}
