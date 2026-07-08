import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { requireAuth } from '@/lib/auth'
import { getPublicProfile } from '@/lib/social/profile'
import { ProfileHeroCard } from '@/components/social/profile-hero-card'
import styles from './profile.module.css'

interface PageProps {
  params: Promise<{ username: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { username } = await params
  return {
    title: `@${username} — Rosso`,
  }
}

// FAZ SOCIAL S3 — Public profil sayfası (route /u/[username]).
//   Dashboard grubu içinde → oturum zorunlu (requireAuth).
//   Profil bulunamazsa / block filtresine takılırsa → 404.
export default async function PublicProfilePage({ params }: PageProps) {
  const { username } = await params
  // Oturum zorunlu (block/mutual durumu viewer bağlamına dayanır).
  await requireAuth(`/u/${username}`)

  const profile = await getPublicProfile(username)
  if (!profile.available) notFound()

  return (
    <main className={styles.page}>
      <ProfileHeroCard profile={profile} />
    </main>
  )
}
