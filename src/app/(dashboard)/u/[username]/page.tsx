import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { requireAuth } from '@/lib/auth'
import { getPublicProfile } from '@/lib/social/profile'
import { isValidUsername } from '@/lib/security/route-params'
import { PublicProfileView } from '@/components/social/public-profile-view'

interface PageProps {
  params: Promise<{ username: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { username } = await params
  // P4: yalnız doğrulanmış username title'a girer (aksi halde generic).
  return {
    title: isValidUsername(username) ? `@${username.toLowerCase()} — Rosso` : 'Profil — Rosso',
  }
}

// FAZ SOCIAL S3 — Public profil sayfası (route /u/[username]).
//   Dashboard grubu içinde → oturum zorunlu (requireAuth).
//   P4: geçersiz username biçimi DB'ye gitmeden 404. Bulunamazsa / block → 404.
export default async function PublicProfilePage({ params }: PageProps) {
  const { username } = await params
  if (!isValidUsername(username)) notFound()

  // Oturum zorunlu (block/mutual durumu viewer bağlamına dayanır).
  await requireAuth(`/u/${username}`)

  const profile = await getPublicProfile(username)
  if (!profile.available) notFound()

  return <PublicProfileView profile={profile} />
}
