import type { Metadata } from 'next'
import Link from 'next/link'
import { POSTS } from './posts'
import styles from './blog.module.css'

export const metadata: Metadata = {
  title: 'Blog — Rosso',
}

export default function BlogPage() {
  return (
    <main className={styles.wrapper}>
      <h1 className={styles.title}>Blog</h1>
      <p className={styles.lead}>Müzik verisi, taşıma ve gizlilik üzerine notlar.</p>

      <div className={styles.list}>
        {POSTS.map((post) => (
          <Link key={post.slug} href={`/blog/${post.slug}`} className={styles.entry}>
            <span className={styles.entryDate}>{post.date}</span>
            <h2 className={styles.entryTitle}>{post.title}</h2>
            <p className={styles.entryExcerpt}>{post.excerpt}</p>
          </Link>
        ))}
      </div>
    </main>
  )
}
