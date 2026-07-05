import 'server-only'

import { createClient } from '@/lib/supabase/server'
import { getDateRange, getTopTracks, getTopArtists } from '@/lib/analytics/engine'
export type Mood = 'Electric Indie' | 'Midnight Jazz' | 'Neon Pop' | 'Lo-fi Dawn'

/**
 * Profil sayfası veri katmanı (Faz 8 öncesi).
 * Tüm sorgular RLS-aktif kullanıcı client'ı kullanır; hata durumunda boş/sıfır
 * döner (sayfa asla patlamaz — servis izolasyonu).
 */

export interface ListeningStats {
  /** Bu ay toplam dinleme dakikası. */
  minutesThisMonth: number
  /** Vault: farklı şarkı sayısı (tüm zamanlar). */
  vaultTracks: number
  /** Gece yarısı sonrası (00:00–05:00) dinleme yüzdesi. */
  afterMidnightPct: number
}

export interface GenreSlice {
  genre: string
  /** 0–100 normalize edilmiş pay. */
  pct: number
}

export interface PeakHour {
  hour: number // 0-23
  playCount: number
}

export interface Streak {
  longestDays: number
}

export interface LastPlayedTrack {
  trackId: string | null
  trackName: string
  artistName: string | null
  playedAt: string
}

export interface HourlyBucket {
  hour: number  // 0-23
  count: number
}

export interface Favorite {
  label: string
  sublabel: string | null
}

export interface ProfileFavorites {
  topSong: Favorite | null
  topArtist: Favorite | null
  topGenre: Favorite | null
}

export interface ProfileData {
  stats: ListeningStats
  genreSpectrum: GenreSlice[]
  peakHour: PeakHour | null
  streak: Streak
  favorites: ProfileFavorites
  archetype: string
  mood: Mood
  /** Baskın müzik türü — LivingAvatar palet seçimi için */
  dominantGenre: string | null
  discoveryScore: number
  lastPlayed: LastPlayedTrack | null
  hourlyBuckets: HourlyBucket[]
  featuredPlaylist: FeaturedPlaylist | null
}

// ---------------------------------------------------------------------------
// getListeningStats — mini stat strip
// ---------------------------------------------------------------------------

export async function getListeningStats(userId: string): Promise<ListeningStats> {
  try {
    const supabase = await createClient()
    const range = getDateRange('month')

    // Yeni şema: play_events yalnızca müzik (content_type kaldırıldı), benzersiz
    // şarkı track_id ile sayılır (raw_track_name kaldırıldı).
    const { data, error } = await supabase
      .from('play_events')
      .select('ms_played, played_at, track_id')
      .eq('user_id', userId)
      .eq('incognito_mode', false)
      .gte('played_at', range.from!.toISOString())
      .lte('played_at', range.to.toISOString())

    if (error || !data) {
      return { minutesThisMonth: 0, vaultTracks: 0, afterMidnightPct: 0 }
    }

    let totalMs = 0
    let afterMidnight = 0
    const distinct = new Set<string>()

    for (const row of data) {
      totalMs += row.ms_played ?? 0
      const hour = new Date(row.played_at).getHours()
      if (hour >= 0 && hour < 5) afterMidnight += 1
      if (row.track_id) distinct.add(row.track_id)
    }

    return {
      minutesThisMonth: Math.round(totalMs / 60000),
      vaultTracks: distinct.size,
      afterMidnightPct:
        data.length > 0 ? Math.round((afterMidnight / data.length) * 100) : 0,
    }
  } catch {
    return { minutesThisMonth: 0, vaultTracks: 0, afterMidnightPct: 0 }
  }
}

// ---------------------------------------------------------------------------
// getGenreSpectrum — genre dağılımı (tracks.metadata join üzerinden)
// ---------------------------------------------------------------------------

export async function getGenreSpectrum(userId: string): Promise<GenreSlice[]> {
  try {
    const supabase = await createClient()

    // tracks tablosunda genre artist-bazlı/metadata olabilir; join ile çekip
    // boşları ayıkla. Veri yoksa boş döner (UI placeholder gösterir).
    const { data, error } = await supabase
      .from('play_events')
      .select('tracks ( genres )')
      .eq('user_id', userId)
      .eq('incognito_mode', false)
      .not('track_id', 'is', null)
      .limit(5000)

    if (error || !data) return []

    const counts = new Map<string, number>()
    for (const row of data as Array<{ tracks: { genres: string[] | null } | null }>) {
      const genres = row.tracks?.genres
      if (!genres || genres.length === 0) continue
      // Çok türlü şarkıda ilk (birincil) türü say.
      const primary = genres[0]
      counts.set(primary, (counts.get(primary) ?? 0) + 1)
    }

    const total = Array.from(counts.values()).reduce((a, b) => a + b, 0)
    if (total === 0) return []

    return Array.from(counts.entries())
      .map(([genre, n]) => ({ genre, pct: Math.round((n / total) * 100) }))
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 6)
  } catch {
    return []
  }
}

// ---------------------------------------------------------------------------
// getPeakListeningHour — en yoğun saat
// ---------------------------------------------------------------------------

export async function getPeakListeningHour(userId: string): Promise<PeakHour | null> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('play_events')
      .select('played_at')
      .eq('user_id', userId)
      .eq('incognito_mode', false)
      .limit(20000)

    if (error || !data || data.length === 0) return null

    const buckets = new Array<number>(24).fill(0)
    for (const row of data) {
      buckets[new Date(row.played_at).getHours()] += 1
    }

    let peak = 0
    for (let h = 1; h < 24; h++) {
      if (buckets[h] > buckets[peak]) peak = h
    }
    return { hour: peak, playCount: buckets[peak] }
  } catch {
    return null
  }
}

// ---------------------------------------------------------------------------
// getLongestStreak — ardışık gün serisi
// ---------------------------------------------------------------------------

export async function getLongestStreak(userId: string): Promise<Streak> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('play_events')
      .select('played_at')
      .eq('user_id', userId)
      .order('played_at', { ascending: true })
      .limit(50000)

    if (error || !data || data.length === 0) return { longestDays: 0 }

    const days = new Set<string>()
    for (const row of data) {
      days.add(new Date(row.played_at).toISOString().slice(0, 10))
    }

    const sorted = Array.from(days).sort()
    let longest = 1
    let current = 1
    for (let i = 1; i < sorted.length; i++) {
      const prev = new Date(sorted[i - 1])
      const cur = new Date(sorted[i])
      const diffDays = Math.round((cur.getTime() - prev.getTime()) / 86_400_000)
      if (diffDays === 1) {
        current += 1
        longest = Math.max(longest, current)
      } else {
        current = 1
      }
    }
    return { longestDays: longest }
  } catch {
    return { longestDays: 0 }
  }
}

// ---------------------------------------------------------------------------
// getTopFavorites — Top Song / Artist / Genre
// ---------------------------------------------------------------------------

export async function getTopFavorites(userId: string): Promise<ProfileFavorites> {
  const [tracks, artists, genres] = await Promise.all([
    getTopTracks(userId, 'alltime', 1),
    getTopArtists(userId, 'alltime', 1),
    getGenreSpectrum(userId),
  ])

  return {
    topSong: tracks[0]
      ? { label: tracks[0].raw_track_name ?? 'Bilinmeyen', sublabel: tracks[0].raw_artist_name }
      : null,
    topArtist: artists[0]
      ? { label: artists[0].artist_name, sublabel: `${artists[0].play_count} çalma` }
      : null,
    topGenre: genres[0] ? { label: genres[0].genre, sublabel: `%${genres[0].pct}` } : null,
  }
}

// ---------------------------------------------------------------------------
// getLastPlayedTrack — en son çalınan şarkı
// ---------------------------------------------------------------------------

export async function getLastPlayedTrack(userId: string): Promise<LastPlayedTrack | null> {
  try {
    const supabase = await createClient()
    // Yeni şema: isim/sanatçı tracks JOIN'inden (raw_* kaldırıldı)
    const { data, error } = await supabase
      .from('play_events')
      .select('played_at, track_id, tracks(title, artists)')
      .eq('user_id', userId)
      .not('track_id', 'is', null)
      .order('played_at', { ascending: false })
      .limit(1)
      .single()

    if (error || !data) return null
    const track = (data as unknown as {
      played_at: string
      track_id: string | null
      tracks: { title: string | null; artists: string[] | null } | null
    })
    return {
      trackId: track.track_id,
      trackName: track.tracks?.title ?? 'Bilinmeyen',
      artistName: track.tracks?.artists?.[0] ?? null,
      playedAt: track.played_at,
    }
  } catch {
    return null
  }
}

// ---------------------------------------------------------------------------
// getHourlyBuckets — günün 24 saati dinleme yoğunluğu
// ---------------------------------------------------------------------------

export async function getHourlyBuckets(userId: string): Promise<HourlyBucket[]> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('play_events')
      .select('played_at')
      .eq('user_id', userId)
      .limit(20000)

    if (error || !data || data.length === 0) return []

    const buckets = new Array<number>(24).fill(0)
    for (const row of data) {
      buckets[new Date(row.played_at).getHours()] += 1
    }
    const max = Math.max(...buckets)
    if (max === 0) return []

    return buckets.map((count, hour) => ({ hour, count }))
  } catch {
    return []
  }
}

// ---------------------------------------------------------------------------
// getFeaturedPlaylist — profilde sabitlenmiş (kullanıcının seçtiği) playlist
// ---------------------------------------------------------------------------

export interface FeaturedPlaylistTrack {
  id: string
  title: string
  artistName: string | null
}

export interface FeaturedPlaylist {
  id: string
  name: string
  platform: string
  coverUrl: string | null
  trackCount: number | null
  tracks: FeaturedPlaylistTrack[]
}

/**
 * featuredPlaylistId, kullanıcının auth `user_metadata.featured_playlist_id`
 * alanında tutulur (avatar_url ile aynı desen) — ayrı bir profiles tablosu
 * gerektirmez. Playlist silinmiş/başka kullanıcıya aitse null döner (RLS +
 * user_id eşleşmesi güvence altına alır).
 */
export async function getFeaturedPlaylist(
  userId: string,
  featuredPlaylistId: string | null,
): Promise<FeaturedPlaylist | null> {
  if (!featuredPlaylistId) return null
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('playlists')
      .select(`
        id, name, platform, cover_url, track_count,
        playlist_tracks ( position, tracks ( id, title, artists ) )
      `)
      .eq('id', featuredPlaylistId)
      .eq('user_id', userId)
      .order('position', { referencedTable: 'playlist_tracks' })
      .limit(3, { referencedTable: 'playlist_tracks' })
      .single()

    if (error || !data) return null

    type Row = {
      id: string
      name: string
      platform: string
      cover_url: string | null
      track_count: number | null
      playlist_tracks: Array<{
        position: number
        tracks: { id: string; title: string | null; artists: string[] | null } | null
      }> | null
    }
    const row = data as unknown as Row

    const tracks = (row.playlist_tracks ?? [])
      .filter((pt) => pt.tracks != null)
      .map((pt) => ({
        id: pt.tracks!.id,
        title: pt.tracks!.title ?? 'Bilinmeyen',
        artistName: pt.tracks!.artists?.[0] ?? null,
      }))

    return {
      id: row.id,
      name: row.name,
      platform: row.platform,
      coverUrl: row.cover_url,
      trackCount: row.track_count,
      tracks,
    }
  } catch {
    return null
  }
}

// ---------------------------------------------------------------------------
// Archetype + mood eşlemesi (statik kural; gerçek ML sonrası)
// ---------------------------------------------------------------------------

/** Peak saat + en güçlü genre → archetype + mood paleti. */
export function deriveArchetype(
  peakHour: PeakHour | null,
  topGenre: string | null,
): { archetype: string; mood: Mood } {
  const night = peakHour != null && (peakHour.hour >= 22 || peakHour.hour < 5)
  const evening = peakHour != null && peakHour.hour >= 17 && peakHour.hour < 22
  const genre = (topGenre ?? '').toLowerCase()

  if (genre.includes('jazz') || genre.includes('soul') || (night && genre.includes('lo-fi'))) {
    return { archetype: 'The Midnight Listener', mood: 'Midnight Jazz' }
  }
  if (genre.includes('pop') || genre.includes('dance') || genre.includes('electro')) {
    return { archetype: 'The Neon Romantic', mood: 'Neon Pop' }
  }
  if (night || genre.includes('lo-fi') || genre.includes('ambient')) {
    return { archetype: 'The Lo-fi Dreamer', mood: 'Lo-fi Dawn' }
  }
  if (evening || genre.includes('indie') || genre.includes('rock') || genre.includes('alt')) {
    return { archetype: 'The Synth Romantic', mood: 'Electric Indie' }
  }
  return { archetype: 'The Synth Romantic', mood: 'Electric Indie' }
}

// ---------------------------------------------------------------------------
// getProfileData — sayfa için birleşik veri
// ---------------------------------------------------------------------------

export async function getProfileData(
  userId: string,
  featuredPlaylistId: string | null = null,
): Promise<ProfileData> {
  const [stats, genreSpectrum, peakHour, streak, favorites, lastPlayed, hourlyBuckets, featuredPlaylist] =
    await Promise.all([
      getListeningStats(userId),
      getGenreSpectrum(userId),
      getPeakListeningHour(userId),
      getLongestStreak(userId),
      getTopFavorites(userId),
      getLastPlayedTrack(userId),
      getHourlyBuckets(userId),
      getFeaturedPlaylist(userId, featuredPlaylistId),
    ])

  const { archetype, mood } = deriveArchetype(
    peakHour,
    favorites.topGenre?.label ?? genreSpectrum[0]?.genre ?? null,
  )

  // Discovery score: şimdilik genre çeşitliliği + vault'tan türetilen makul
  // statik-benzeri skor (gerçek hesap Faz 4 analytics genişlemesinde).
  const diversity = Math.min(genreSpectrum.length * 12, 60)
  const vaultBonus = Math.min(Math.floor(stats.vaultTracks / 25), 40)
  const discoveryScore = Math.min(100, diversity + vaultBonus)

  const dominantGenre = favorites.topGenre?.label ?? genreSpectrum[0]?.genre ?? null

  return { stats, genreSpectrum, peakHour, streak, favorites, archetype, mood, dominantGenre, discoveryScore, lastPlayed, hourlyBuckets, featuredPlaylist }
}
