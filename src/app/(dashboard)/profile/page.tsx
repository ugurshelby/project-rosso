import dynamic from 'next/dynamic'
import { requireAuth } from '@/lib/auth'
import { getProfileData } from '@/lib/profile/queries'
import { HeroCard } from '@/components/profile/HeroCard'
import { FavoritesStrip } from '@/components/profile/FavoritesStrip'
import { ListeningSignature } from '@/components/profile/ListeningSignature'
import { ShareProfileButton } from '@/components/profile/ShareProfileButton'

const GenreSpectrum = dynamic(
  () => import('@/components/profile/GenreSpectrum').then(m => ({ default: m.GenreSpectrum }))
)

export const metadata = {
  title: 'Profil — Rosso',
}

export default async function ProfilePage() {
  const user = await requireAuth('/profile')
  const profile = await getProfileData(user.id)

  const displayName =
    (user.user_metadata?.display_name as string | undefined) ??
    user.email?.split('@')[0] ??
    'Dinleyici'
  const handle = `@${user.email?.split('@')[0] ?? 'rosso'}`
  const memberSince = user.created_at
    ? new Date(user.created_at).toLocaleDateString('tr-TR', { year: 'numeric', month: 'long' })
    : null

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="flex items-start justify-between gap-4">
        <h1 className="font-display text-2xl font-bold text-(--color-text-primary)">
          Müzik Kimliğin
        </h1>
        <ShareProfileButton handle={handle} />
      </div>

      <HeroCard
        displayName={displayName}
        handle={handle}
        memberSince={memberSince}
        archetype={profile.archetype}
        mood={profile.mood}
        dominantGenre={profile.dominantGenre}
        stats={profile.stats}
      />

      <FavoritesStrip favorites={profile.favorites} />

      <GenreSpectrum slices={profile.genreSpectrum} />

      <ListeningSignature
        discoveryScore={profile.discoveryScore}
        peakHour={profile.peakHour}
        streak={profile.streak}
      />
    </div>
  )
}
