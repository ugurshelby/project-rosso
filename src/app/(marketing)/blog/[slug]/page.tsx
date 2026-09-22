import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { MarketingAtmosphere } from '@/components/marketing/MarketingAtmosphere'
import { POSTS, getPost, readingMinutes, formatPostDate } from '../posts'
import styles from '../blog.module.css'
import { YaziYapisalVeri, KirintiYolu } from '@/components/seo/structured-data'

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
  return {
    // Marka son eki kök şablondan (`%s — Rosso`) gelir; burada da yazmak
    // başlığı "… — Rosso — Rosso" yapıyordu.
    title: post ? post.title : 'Yazı bulunamadı',
    description: post?.excerpt,
    alternates: { canonical: `/blog/${slug}` },
  }
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const post = getPost(slug)
  if (!post) notFound()

  const readTime = readingMinutes(post)
  const index = ORDERED.findIndex((p) => p.slug === slug)
  const newer = index > 0 ? ORDERED[index - 1] : null
  const older = index < ORDERED.length - 1 ? ORDERED[index + 1] : null

  const [lede, ...paragraphs] = post.body

  return (
    <main className={`mkt-page ${styles.wrapper}`}>
      <MarketingAtmosphere />
      <KirintiYolu
        parcalar={[
          { ad: 'Ana sayfa', yol: '/' },
          { ad: 'Blog', yol: '/blog' },
          { ad: post.title, yol: `/blog/${post.slug}` },
        ]}
      />
      <YaziYapisalVeri
        baslik={post.title}
        ozet={post.excerpt}
        tarih={post.date}
        slug={post.slug}
      />
      <article className={styles.postWrapper}>
        <Link href="/blog" className={styles.backLink}>
          <ArrowLeft size={14} aria-hidden />
          Tüm yazılar
        </Link>

        <header className={styles.postHeader}>
          <div className={styles.postMeta}>
            <span className={styles.topicTag}>{post.topic}</span>
            <span className={styles.metaDot} aria-hidden="true" />
            <span className={styles.metaText}>{formatPostDate(post.date, 'long')}</span>
            <span className={styles.metaDot} aria-hidden="true" />
            <span className={styles.metaText}>{readTime} dk okuma</span>
          </div>
          <h1 className={styles.postTitle}>{post.title}</h1>
          {lede && <p className={styles.postLede}>{lede}</p>}
        </header>

        <div className={styles.postBody}>
          {paragraphs.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>

        <div className={styles.postFootRule} aria-hidden="true" />

        {(newer || older) && (
          <nav className={styles.postNav} aria-label="Yazılar arası gezinme">
            {older ? (
              <Link href={`/blog/${older.slug}`} className={styles.postNavLink}>
                <span className={styles.postNavDir}>
                  <ArrowLeft size={13} aria-hidden />
                  Önceki yazı
                </span>
                <span className={styles.postNavTitle}>{older.title}</span>
              </Link>
            ) : (
              <span className={styles.postNavEmpty} aria-hidden="true" />
            )}
            {newer ? (
              <Link
                href={`/blog/${newer.slug}`}
                className={`${styles.postNavLink} ${styles.postNavLinkNext}`}
              >
                <span className={styles.postNavDir}>
                  Sonraki yazı
                  <ArrowRight size={13} aria-hidden />
                </span>
                <span className={styles.postNavTitle}>{newer.title}</span>
              </Link>
            ) : (
              <span className={styles.postNavEmpty} aria-hidden="true" />
            )}
          </nav>
        )}

        <section className={styles.postCta} aria-label="Kayıt ol">
          <h2 className={styles.postCtaTitle}>Geçmişini keşfet</h2>
          <p className={styles.postCtaSub}>
            Rosso alfa aşamasında ve ücretsiz. Bağlan, kütüphaneni taşı,
            dinleme alışkanlıklarına bak.
          </p>
          <Link href="/register" className="mkt-btn-primary">
            Geçmişini keşfet
            <ArrowUpRight size={16} aria-hidden />
          </Link>
        </section>
      </article>
    </main>
  )
}
