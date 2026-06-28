import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { POSTS, getPost } from '../posts'
import styles from '../blog.module.css'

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
      </div>
    </main>
  )
}
