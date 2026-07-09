import { requireAuth } from '@/lib/auth'
import { getProfileData } from '@/lib/profile/queries'
import { getTopTracks, getTopArtists } from '@/lib/analytics/engine'
import { getMyMainPhotoUrl } from '@/lib/social/my-avatar'
import { ProfileHeader } from '@/components/profile/ProfileHeader'
import { resolveAvatarUrl } from '@/components/user-avatar'
import { PinnedPlaylist } from '@/components/profile/PinnedPlaylist'
import { TopTracksCard } from '@/components/profile/TopTracksCard'
import { LastPlayedCard } from '@/components/profile/LastPlayedCard'
import { ListeningIntensityCard } from '@/components/profile/ListeningIntensityCard'
import { StreakGenreCard } from '@/components/profile/StreakGenreCard'
import { TopArtistCard } from '@/components/profile/TopArtistCard'
import { DiscoveryScoreCard } from '@/components/profile/DiscoveryScoreCard'
import styles from './profile.module.css'

export const metadata = {
  title: 'Profil — Rosso',
}

export default async function ProfilePage() {
  const user = await requireAuth('/profile')
  const featuredPlaylistId =
    (user.user_metadata?.featured_playlist_id as string | undefined) ?? null

  const [profile, topTracks, topArtists, mainPhotoUrl] = await Promise.all([
    getProfileData(user.id, featuredPlaylistId),
    getTopTracks(user.id, 'alltime', 5),
    getTopArtists(user.id, 'alltime', 5),
    getMyMainPhotoUrl(user.id),
  ])

  const displayName =
    (user.user_metadata?.display_name as string | undefined) ??
    user.email?.split('@')[0] ??
    'Dinleyici'

  // Sosyal ana foto önceliklidir; yoksa auth metadata avatar'ına düş.
  const avatarUrl = mainPhotoUrl ?? resolveAvatarUrl(user.user_metadata)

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

  // Dinleme zamanı etiketi (afterMidnightPct > %15 → Gece Dinleyicisi, diğer heuristic)
  const timeTag =
    profile.stats.afterMidnightPct >= 15 ? 'Gece Dinleyicisi'
    : profile.peakHour != null && profile.peakHour.hour >= 6 && profile.peakHour.hour < 12 ? 'Sabah Dinleyicisi'
    : profile.peakHour != null && profile.peakHour.hour >= 17 ? 'Akşam Dinleyicisi'
    : 'Gün Boyu Dinleyici'

  return (
    <div className={styles.page}>
      {/* ── Profil header (tam genişlik) ── */}
      <ProfileHeader
        displayName={displayName}
        handle={handle}
        memberSince={memberSince}
        archetype={profile.archetype}
        dominantGenre={profile.dominantGenre ?? 'Rock'}
        timeTag={timeTag as 'Gece Dinleyicisi' | 'Sabah Dinleyicisi' | 'Akşam Dinleyicisi' | 'Gün Boyu Dinleyici'}
        peakHour={profile.peakHour?.hour ?? null}
        stats={profile.stats}
        avatarUrl={avatarUrl}
      />

      {/* ── 2 sütun içerik grid ── */}
      <div className={styles.grid}>
        {/* Sol sütun: Sabitlenmiş Liste + En İyi (sabit, dokunulmadı) */}
        <div className={styles.leftCol}>
          <PinnedPlaylist playlist={profile.featuredPlaylist} />
          <TopTracksCard tracks={trackRows} artists={artistRows} />
        </div>

        {/* Sağ sütun: Son Çalınan + Dinleme Yoğunluğu + 2×2 alt grid */}
        <div className={styles.rightCol}>
          <LastPlayedCard track={profile.lastPlayed} />
          <ListeningIntensityCard
            buckets={profile.hourlyBuckets}
            peakHour={profile.peakHour?.hour ?? null}
          />
          {/* 2×2 alt kart grid */}
          <div className={styles.bottomGrid}>
            <StreakGenreCard
              streak={profile.streak}
              genreSpectrum={profile.genreSpectrum}
            />
            <TopArtistCard
              topArtist={profile.favorites.topArtist}
              topSong={profile.favorites.topSong}
            />
            <DiscoveryScoreCard
              score={profile.discoveryScore}
              genreCount={profile.genreSpectrum.length}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
