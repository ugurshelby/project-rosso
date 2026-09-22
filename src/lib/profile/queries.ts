import 'server-only'

import { createClient } from '@/lib/supabase/server'

/** Çağıranın verdiği istemci (servis ya da oturum) — ikisi de aynı tipli Supabase istemcisi. */
type Db = Awaited<ReturnType<typeof createClient>>
import { getDateRange, getTopTracks, getTopArtists, getDashboardStats } from '@/lib/analytics/engine'
import { getTastePackage } from '@/lib/analytics/identity'
import { getPlaylistExternalUrl } from '@/lib/platforms'
import type { Platform } from '@rosso/shared-types'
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
  /** Şu an devam eden ardışık gün sayısı — bugün veya dün dinlenmişse geriye
   *  doğru sayılır (bugün henüz dinlenmediyse seri "kırılmış" sayılmaz, çünkü
   *  gün henüz bitmedi). 2026-07-17, Efendim: "sadece en uzun seri değil, şu an
   *  kaçıncı gündeyim de görmek istiyorum." */
  currentDays: number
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
  /** Şarkı favorisiyse detay linki için (2026-07-16: her track tıklanabilir). */
  trackId?: string | null
  /** Toplam dinleme dakikası — hem sanatçı hem şarkı için (2026-07-17,
   *  Efendim: "artistin süresi var ama track'in yok, ikisinde de olmalı"). */
  minutesPlayed?: number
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
// 0106: tüm all-time/dönemsel taramalar DB tarafında toplayan RPC'lere taşındı.
// Eski fetchAllPlayedAt sayfalaması PAGE_SIZE=10000 kullandığı için PostgREST'in
// 1000-satır tavanında ilk turda duruyor, verinin %99'unu görmüyordu (§1.65).

export async function getListeningStats(userId: string, client?: Db): Promise<ListeningStats> {
  try {
    const range = getDateRange('month')
    const supabase = client ?? (await createClient())

    const { data, error } = await supabase.rpc('user_listening_stats', {
      p_user_id: userId,
      p_from: range.from!.toISOString(),
      p_to: range.to.toISOString(),
    })

    const row = data?.[0]
    if (error || !row || Number(row.play_count) === 0) {
      return { minutesThisMonth: 0, vaultTracks: 0, afterMidnightPct: 0 }
    }

    const plays = Number(row.play_count)
    return {
      minutesThisMonth: Math.round(Number(row.total_ms) / 60000),
      vaultTracks: Number(row.distinct_tracks),
      afterMidnightPct: Math.round((Number(row.after_midnight) / plays) * 100),
    }
  } catch {
    return { minutesThisMonth: 0, vaultTracks: 0, afterMidnightPct: 0 }
  }
}

// ---------------------------------------------------------------------------
// getGenreSpectrum — genre dağılımı (tracks.metadata join üzerinden)
// ---------------------------------------------------------------------------

/**
 * 2026-07-31 (Aşama 3 · paket #4): `user_stats_pkg`'den okunuyor (0165).
 * Önce `user_genre_primary_counts` RPC'si — 121–1276 ms; şimdi 0,015 ms.
 *
 * Profil sayfası Faz 3+ yüzeyi olduğu için `p_source` dallanması YOK
 * (Dashboard'daki Faz 2 yolu buraya uğramıyor). Paket yoksa boş dizi döner —
 * sayfa zaten tür haritasını gizler, canlı hesaba DÜŞMEZ (§12.4-A).
 *
 * ⚠ Yüzde mantığı `getDashboardStats` ile ORTAK girdi kullanıyor (aynı paket,
 * aynı `genres` dizisi) — ayrışırlarsa aynı kullanıcı iki yüzeyde farklı tür
 * görür ve hiçbir test bunu yakalamaz.
 */
export async function getGenreSpectrum(userId: string, client?: Db): Promise<GenreSlice[]> {
  try {
    const stats = await getDashboardStats(userId)
    const genres = stats.topGenres
    if (genres && genres.length > 0) {
      const total = genres.reduce((a, r) => a + r.count, 0)
      if (total > 0) {
        return genres
          .map((r) => ({
            genre: r.genre,
            pct: Math.round((r.count / total) * 100),
          }))
          .slice(0, 6)
      }
    }

    const supabase = client ?? (await createClient())

    // FALLBACK 1: user_genre_vectors (dominant_genre & vector jsonb)
    const { data: gv } = await supabase
      .from('user_genre_vectors')
      .select('dominant_genre, vector')
      .eq('user_id', userId)
      .maybeSingle()

    if (gv?.vector && typeof gv.vector === 'object' && Object.keys(gv.vector).length > 0) {
      const entries = Object.entries(gv.vector as Record<string, number>)
        .filter(([g, w]) => Boolean(g) && typeof w === 'number' && w > 0)
        .sort((a, b) => (b[1] as number) - (a[1] as number))
        .slice(0, 6)
      const sumWeight = entries.reduce((acc, [, w]) => acc + (w as number), 0)
      if (sumWeight > 0) {
        return entries.map(([genre, weight]) => ({
          genre,
          pct: Math.round(((weight as number) / sumWeight) * 100),
        }))
      }
    }

    // FALLBACK 2: user_genre_primary_counts RPC
    const { data: counts } = await supabase.rpc('user_genre_primary_counts', {
      p_user_id: userId,
      p_source: undefined,
    })

    if (counts && Array.isArray(counts) && counts.length > 0) {
      const total = counts.reduce((acc, c) => acc + Number(c.play_count || 0), 0)
      if (total > 0) {
        return counts.slice(0, 6).map((c) => ({
          genre: c.genre,
          pct: Math.round((Number(c.play_count || 0) / total) * 100),
        }))
      }
    }

    return []
  } catch {
    return []
  }
}

// ---------------------------------------------------------------------------
// getPeakListeningHour — en yoğun saat
// ---------------------------------------------------------------------------

export async function getPeakListeningHour(userId: string, client?: Db): Promise<PeakHour | null> {
  try {
    // 0106: DB tarafında saatlik toplama, Europe/Istanbul (§1.65 düzeltmesi).
    const supabase = client ?? (await createClient())
    const { data, error } = await supabase.rpc('user_hourly_play_counts', {
      p_user_id: userId,
    })

    if (error || !data || data.length === 0) return null

    const buckets = new Array<number>(24).fill(0)
    for (const row of data) {
      buckets[row.hour] = Number(row.play_count)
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

export async function getLongestStreak(userId: string, client?: Db): Promise<Streak> {
  try {
    // 0106: gaps-and-islands hesabı DB'de (Europe/Istanbul gün sınırı).
    // Güncel seri: son dinlenen gün bugün YA DA dün ise sayılır (§1.65 düzeltmesi).
    const supabase = client ?? (await createClient())
    const { data, error } = await supabase.rpc('user_streaks', {
      p_user_id: userId,
    })

    const row = data?.[0]
    if (error || !row) return { longestDays: 0, currentDays: 0 }

    return {
      longestDays: Number(row.longest_days),
      currentDays: Number(row.current_days),
    }
  } catch {
    return { longestDays: 0, currentDays: 0 }
  }
}

// ---------------------------------------------------------------------------
// getTopFavorites — Top Song / Artist / Genre
// ---------------------------------------------------------------------------

export async function getTopFavorites(userId: string, client?: Db): Promise<ProfileFavorites> {
  const supabase = client ?? (await createClient())

  if (client) {
    try {
      const { data: strips } = await supabase
        .from('user_top_strips')
        .select('rank, track_id, title, artist')
        .eq('user_id', userId)
        .eq('strip', 'now')
        .order('rank', { ascending: true })
        .limit(5)

      const topTrackRow = strips?.[0]
      const topArtistName = topTrackRow?.artist ?? null
      const genres = await getGenreSpectrum(userId, supabase)

      return {
        topSong: topTrackRow
          ? {
              label: topTrackRow.title ?? 'Bilinmeyen',
              sublabel: topTrackRow.artist,
              trackId: topTrackRow.track_id,
              minutesPlayed: 0,
            }
          : null,
        topArtist: topArtistName
          ? {
              label: topArtistName,
              sublabel: 'Top Artist',
              minutesPlayed: 0,
            }
          : null,
        topGenre: genres[0] ? { label: genres[0].genre, sublabel: `%${genres[0].pct}` } : null,
      }
    } catch {
      // Fallback
    }
  }

  const [tracks, artists, genres] = await Promise.all([
    getTopTracks(userId, 'alltime', 1),
    getTopArtists(userId, 'alltime', 1),
    getGenreSpectrum(userId, supabase),
  ])

  return {
    topSong: tracks[0]
      ? {
          label: tracks[0].raw_track_name ?? 'Bilinmeyen',
          sublabel: tracks[0].raw_artist_name,
          trackId: tracks[0].track_id,
          minutesPlayed: Math.round(tracks[0].total_ms / 60000),
        }
      : null,
    topArtist: artists[0]
      ? {
          label: artists[0].artist_name,
          sublabel: `${artists[0].play_count} çalma`,
          minutesPlayed: Math.round(artists[0].total_ms / 60000),
        }
      : null,
    topGenre: genres[0] ? { label: genres[0].genre, sublabel: `%${genres[0].pct}` } : null,
  }
}

// ---------------------------------------------------------------------------
// getLastPlayedTrack — en son çalınan şarkı
// ---------------------------------------------------------------------------

export async function getLastPlayedTrack(userId: string, client?: Db): Promise<LastPlayedTrack | null> {
  try {
    const supabase = client ?? (await createClient())

    if (client) {
      const { data: pe } = await supabase
        .from('play_events')
        .select('track_id, played_at, tracks(id, title, artists)')
        .eq('user_id', userId)
        .not('track_id', 'is', null)
        .order('played_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (pe) {
        const tr = pe.tracks as { title?: string | null; artists?: string[] | null } | null
        return {
          trackId: pe.track_id,
          trackName: tr?.title ?? 'Bilinmeyen',
          artistName: tr?.artists?.[0] ?? null,
          playedAt: pe.played_at,
        }
      }
    }

    const { data, error } = await supabase.rpc('get_public_last_played', {
      p_user_id: userId,
    })

    const row = (data as Array<{
      track_id: string | null
      title: string | null
      artist: string | null
      played_at: string
    }> | null)?.[0]

    if (error || !row) return null
    return {
      trackId: row.track_id,
      trackName: row.title ?? 'Bilinmeyen',
      artistName: row.artist,
      playedAt: row.played_at,
    }
  } catch {
    return null
  }
}

// ---------------------------------------------------------------------------
// getHourlyBuckets — günün 24 saati dinleme yoğunluğu
// ---------------------------------------------------------------------------

export async function getHourlyBuckets(userId: string, client?: Db): Promise<HourlyBucket[]> {
  try {
    // 0106: DB tarafında saatlik toplama, Europe/Istanbul (§1.65 düzeltmesi).
    const supabase = client ?? (await createClient())
    const { data, error } = await supabase.rpc('user_hourly_play_counts', {
      p_user_id: userId,
    })

    if (error || !data || data.length === 0) return []

    const buckets = new Array<number>(24).fill(0)
    for (const row of data) {
      buckets[row.hour] = Number(row.play_count)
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
  externalUrl: string | null
}

export async function getFeaturedPlaylist(
  userId: string,
  featuredPlaylistId: string | null,
  client?: Db,
): Promise<FeaturedPlaylist | null> {
  if (!featuredPlaylistId) return null
  try {
    const supabase = client ?? (await createClient())
    const { data, error } = await supabase
      .from('playlists')
      .select(`
        id, name, platform, platform_id, cover_url, track_count,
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
      platform_id: string | null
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
      externalUrl: getPlaylistExternalUrl(row.platform as Platform, row.platform_id),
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
  client?: Db,
): Promise<ProfileData> {
  const supabase = client ?? (await createClient())
  const tastePkg = await getTastePackage(userId)

  const [stats, genreSpectrum, peakHourFallback, streak, favorites, lastPlayed, hourlyFallback, featuredPlaylist] =
    await Promise.all([
      getListeningStats(userId, supabase),
      getGenreSpectrum(userId, supabase),
      tastePkg ? Promise.resolve(null) : getPeakListeningHour(userId, supabase),
      getLongestStreak(userId, supabase),
      getTopFavorites(userId, supabase),
      getLastPlayedTrack(userId, supabase),
      tastePkg ? Promise.resolve([]) : getHourlyBuckets(userId, supabase),
      getFeaturedPlaylist(userId, featuredPlaylistId, supabase),
    ])

  const hourlyBuckets: HourlyBucket[] = tastePkg
    ? tastePkg.chronotype.hourlyData.map((h) => ({ hour: h.hour, count: h.play_count }))
    : hourlyFallback

  const peakHour: PeakHour | null = tastePkg
    ? (tastePkg.chronotype.available
        ? { hour: tastePkg.chronotype.peakHour, playCount: tastePkg.chronotype.hourlyData[tastePkg.chronotype.peakHour]?.play_count ?? 0 }
        : null)
    : peakHourFallback

  const { archetype, mood } = deriveArchetype(
    peakHour,
    favorites.topGenre?.label ?? genreSpectrum[0]?.genre ?? null,
  )

  const diversity = Math.min(genreSpectrum.length * 12, 60)
  const vaultBonus = Math.min(Math.floor(stats.vaultTracks / 25), 40)
  const discoveryScore = Math.min(100, diversity + vaultBonus)

  const dominantGenre = favorites.topGenre?.label ?? genreSpectrum[0]?.genre ?? null

  return { stats, genreSpectrum, peakHour, streak, favorites, archetype, mood, dominantGenre, discoveryScore, lastPlayed, hourlyBuckets, featuredPlaylist }
}
