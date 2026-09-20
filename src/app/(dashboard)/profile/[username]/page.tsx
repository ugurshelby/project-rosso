import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { requireAuth } from '@/lib/auth'
import { getPublicProfile } from '@/lib/social/profile'
import { isValidUsername, isUuid } from '@/lib/security/route-params'
import { PublicProfileView } from '@/components/social/public-profile-view'

interface PageProps {
  params: Promise<{ username: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { username } = await params
  const valid = isValidUsername(username) || isUuid(username)
  return {
    title: valid ? `@${username.toLowerCase()} — Rosso` : 'Profile — Rosso',
  }
}

/**
 * Public/User profile route (/profile/[userId] veya /profile/[username]).
 * Hem username hem UUID (userId) parametrelerini çözer, zengin müzikal
 * kimliği ve evrensel bileşenleri sunar.
 */
export default async function UserProfilePage({ params }: PageProps) {
  const { username } = await params
  if (!isValidUsername(username) && !isUuid(username)) notFound()

  await requireAuth(`/profile/${username}`)

  const profile = await getPublicProfile(username)
  if (!profile.available) notFound()

  return <PublicProfileView profile={profile} />
}
