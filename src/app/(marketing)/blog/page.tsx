import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { POSTS } from './posts'
import styles from './blog.module.css'

const sortedPosts = [...POSTS].sort((a, b) => b.date.localeCompare(a.date))

export const metadata: Metadata = {
  title: 'Blog — Rosso',
  description: 'Müzik verisi, taşıma ve gizlilik üzerine notlar.',
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('tr-TR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export default function BlogPage() {
  return (
    <main className={styles.wrapper}>
      <header className={styles.hero}>
        <div className={styles.heroLeft}>
          <span className={styles.eyebrow}>Yayınlar</span>
          <h1 className={styles.title}>Blog</h1>
          <p className={styles.lead}>
            Müzik verisi, platform taşıma ve gizlilik üzerine notlar.
          </p>
        </div>
        <span className={styles.heroCount} aria-hidden="true">
          {String(sortedPosts.length).padStart(2, '0')}
        </span>
      </header>

      <div className={styles.divider}>
        <hr />
      </div>

      <div className={styles.list}>
        {sortedPosts.map((post) => (
          <Link key={post.slug} href={`/blog/${post.slug}`} className={styles.entry}>
            <span className={styles.entryDate}>{formatDate(post.date)}</span>
            <div className={styles.entryContent}>
              <h2 className={styles.entryTitle}>{post.title}</h2>
              <p className={styles.entryExcerpt}>{post.excerpt}</p>
            </div>
            <ArrowRight size={16} className={styles.entryArrow} aria-hidden="true" />
          </Link>
        ))}
      </div>

      <section className={styles.ctaBand} aria-label="Rosso'yu dene">
        <div className={styles.ctaBandGlow} aria-hidden />
        <div className={styles.ctaBandInner}>
          <h2 className={styles.ctaBandTitle}>Bunları kendi verinde gör.</h2>
          <p className={styles.ctaBandSub}>
            Rosso alfa aşamasında — bağlan, kütüphaneni taşı ve dinleme
            geçmişini okunabilir bir hikayeye dönüştür.
          </p>
          <Link href="/register" className={styles.ctaBandButton}>
            Ücretsiz başla
            <ArrowRight size={18} aria-hidden />
          </Link>
        </div>
      </section>
    </main>
  )
}
