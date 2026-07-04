import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { POSTS, getPost } from '../posts'
import styles from '../blog.module.css'

const ORDERED = [...POSTS].sort((a, b) => b.date.localeCompare(a.date))

export function generateStaticParams() {
  return POSTS.map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const post = getPost(slug)
  return { title: post ? `${post.title} — Rosso` : 'Yazı bulunamadı — Rosso' }
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const post = getPost(slug)
  if (!post) notFound()

  const readTime = Math.max(1, Math.ceil(post.body.join(' ').split(' ').length / 200))

  const index = ORDERED.findIndex((p) => p.slug === slug)
  const newer = index > 0 ? ORDERED[index - 1] : null
  const older = index < ORDERED.length - 1 ? ORDERED[index + 1] : null

  return (
    <main className={styles.wrapper}>
      <div className={styles.postWrapper}>
        <Link href="/blog" className={styles.backLink}>
          <ArrowLeft size={14} aria-hidden />
          Tüm yazılar
        </Link>
        <div className={styles.postMeta}>
          <span className={styles.postDate}>
            {new Date(post.date).toLocaleDateString('tr-TR', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </span>
          <span className={styles.postDot} aria-hidden="true" />
          <span className={styles.postReadTime}>{readTime} dk okuma</span>
        </div>
        <h1 className={styles.postTitle}>{post.title}</h1>
        <article className={styles.postBody}>
          {post.body.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </article>

        {(newer || older) && (
          <nav className={styles.postNav} aria-label="Yazılar arası gezinme">
            {older ? (
              <Link href={`/blog/${older.slug}`} className={styles.postNavLink}>
                <span className={styles.postNavDir}>
                  <ArrowLeft size={13} aria-hidden />
                  Önceki
                </span>
                <span className={styles.postNavTitle}>{older.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {newer ? (
              <Link
                href={`/blog/${newer.slug}`}
                className={`${styles.postNavLink} ${styles.postNavLinkNext}`}
              >
                <span className={styles.postNavDir}>
                  Sonraki
                  <ArrowRight size={13} aria-hidden />
                </span>
                <span className={styles.postNavTitle}>{newer.title}</span>
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}

        <section className={styles.postCta} aria-label="Rosso'yu dene">
          <h2 className={styles.postCtaTitle}>Kendi müzik hikayeni oku.</h2>
          <p className={styles.postCtaSub}>
            Rosso alfa aşamasında ve ücretsiz. Bağlan, kütüphaneni taşı,
            dinleme geçmişini keşfet.
          </p>
          <Link href="/register" className={styles.postCtaButton}>
            Ücretsiz başla
            <ArrowRight size={16} aria-hidden />
          </Link>
        </section>
      </div>
    </main>
  )
}
