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
  return {
    title: isValidUsername(username) ? `@${username.toLowerCase()} — Rosso` : 'Profile — Rosso',
  }
}

export default async function PublicProfilePage({ params }: PageProps) {
  const { username } = await params
  if (!isValidUsername(username)) notFound()

  await requireAuth(`/u/${username}`)

  const profile = await getPublicProfile(username)
  if (!profile.available) notFound()

  return <PublicProfileView profile={profile} />
}
