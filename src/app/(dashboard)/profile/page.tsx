import { requireAuth } from '@/lib/auth'
import { getProfileData } from '@/lib/profile/queries'
import { getTopTracks, getTopArtists } from '@/lib/analytics/engine'
import { ProfileHeader } from '@/components/profile/ProfileHeader'
import { PinnedPlaylist } from '@/components/profile/PinnedPlaylist'
import { TopTracksCard } from '@/components/profile/TopTracksCard'
import { LastPlayedCard } from '@/components/profile/LastPlayedCard'
import { ListeningIntensityCard } from '@/components/profile/ListeningIntensityCard'
import { StreakGenreCard } from '@/components/profile/StreakGenreCard'
import styles from './profile.module.css'

export const metadata = {
  title: 'Profil — Rosso',
}

export default async function ProfilePage() {
  const user = await requireAuth('/profile')
  const [profile, topTracks, topArtists] = await Promise.all([
    getProfileData(user.id),
    getTopTracks(user.id, 'alltime', 5),
    getTopArtists(user.id, 'alltime', 5),
  ])

  const displayName =
    (user.user_metadata?.display_name as string | undefined) ??
    user.email?.split('@')[0] ??
    'Dinleyici'

  const handle = `@${user.email?.split('@')[0] ?? 'rosso'}`
  const memberSince = user.created_at
    ? new Date(user.created_at).toLocaleDateString('tr-TR', { year: 'numeric', month: 'long' })
    : null

  const trackRows = topTracks.map((t, i) => ({
    rank: i + 1,
    trackName: t.raw_track_name ?? 'Bilinmeyen',
    artistName: t.raw_artist_name ?? null,
    playCount: t.play_count,
  }))

  const artistRows = topArtists.map((a, i) => ({
    rank: i + 1,
    artistName: a.artist_name,
    playCount: a.play_count,
  }))

  return (
    <div className={styles.page}>
      {/* ── Profil header (tam genişlik) ── */}
      <ProfileHeader
        displayName={displayName}
        handle={handle}
        memberSince={memberSince}
        archetype={profile.archetype}
        stats={profile.stats}
      />

      {/* ── 2 sütun içerik grid ── */}
      <div className={styles.grid}>
        {/* Sol sütun */}
        <div className={styles.leftCol}>
          <PinnedPlaylist favorites={profile.favorites} topTracks={trackRows} />
          <TopTracksCard tracks={trackRows} artists={artistRows} />
        </div>

        {/* Sağ sütun */}
        <div className={styles.rightCol}>
          <LastPlayedCard track={profile.lastPlayed} />
          <ListeningIntensityCard
            buckets={profile.hourlyBuckets}
            peakHour={profile.peakHour?.hour ?? null}
          />
          <StreakGenreCard
            streak={profile.streak}
            genreSpectrum={profile.genreSpectrum}
          />
        </div>
      </div>
    </div>
  )
}
