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

  return (
    <main className={styles.wrapper}>
      <Link href="/blog" className={styles.backLink}>
        <ArrowLeft size={16} aria-hidden />
        Tüm yazılar
      </Link>
      <span className={styles.postDate}>{post.date}</span>
      <h1 className={styles.postTitle}>{post.title}</h1>
      <article className={styles.postBody}>
        {post.body.map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </article>
    </main>
  )
}
