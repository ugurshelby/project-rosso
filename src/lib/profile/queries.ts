import 'server-only'

import { createClient } from '@/lib/supabase/server'
import { getDateRange, getTopTracks, getTopArtists } from '@/lib/analytics/engine'
import { localHour, localDayKey } from '@/lib/analytics/timezone'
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
// Sayfalama yardımcısı — Supabase varsayılan 1000-satır limitini aşar.
// Tek .limit(N) çağrıları verinin çoğunu görmezden geliyordu (5000/20000
// eşikleri 123k kayıtta %84-96 veri kaybı demekti). Tüm sayfalar okunur.
// ---------------------------------------------------------------------------

const PAGE_SIZE = 10000

async function fetchAllPlayedAt(
  userId: string,
  opts: {
    columns: string
    withTrackId?: boolean
    from?: string
    to?: string
    order?: boolean
  },
): Promise<Array<Record<string, unknown>>> {
  const supabase = await createClient()
  const all: Array<Record<string, unknown>> = []
  let offset = 0

  while (true) {
    let query = supabase
      .from('play_events')
      .select(opts.columns)
      .eq('user_id', userId)
      .eq('incognito_mode', false)
      .range(offset, offset + PAGE_SIZE - 1)

    if (opts.withTrackId) query = query.not('track_id', 'is', null)
    if (opts.from) query = query.gte('played_at', opts.from)
    if (opts.to) query = query.lte('played_at', opts.to)
    if (opts.order) query = query.order('played_at', { ascending: true })

    const { data, error } = await query
    if (error || !data) break
    all.push(...(data as unknown as Array<Record<string, unknown>>))
    if (data.length < PAGE_SIZE) break
    offset += PAGE_SIZE
  }

  return all
}

// ---------------------------------------------------------------------------
// getListeningStats — mini stat strip
// ---------------------------------------------------------------------------

export async function getListeningStats(userId: string): Promise<ListeningStats> {
  try {
    const range = getDateRange('month')

    // Yeni şema: play_events yalnızca müzik (content_type kaldırıldı), benzersiz
    // şarkı track_id ile sayılır (raw_track_name kaldırıldı). Sayfalama ile tam okuma.
    const rows = (await fetchAllPlayedAt(userId, {
      columns: 'ms_played, played_at, track_id',
      from: range.from!.toISOString(),
      to: range.to.toISOString(),
    })) as Array<{ ms_played: number | null; played_at: string; track_id: string | null }>

    if (rows.length === 0) {
      return { minutesThisMonth: 0, vaultTracks: 0, afterMidnightPct: 0 }
    }

    let totalMs = 0
    let afterMidnight = 0
    const distinct = new Set<string>()

    for (const row of rows) {
      totalMs += row.ms_played ?? 0
      const hour = localHour(row.played_at)
      if (hour >= 0 && hour < 5) afterMidnight += 1
      if (row.track_id) distinct.add(row.track_id)
    }

    return {
      minutesThisMonth: Math.round(totalMs / 60000),
      vaultTracks: distinct.size,
      afterMidnightPct:
        rows.length > 0 ? Math.round((afterMidnight / rows.length) * 100) : 0,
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
    // tracks tablosunda genre artist-bazlı/metadata olabilir; join ile çekip
    // boşları ayıkla. Veri yoksa boş döner (UI placeholder gösterir).
    // Sayfalama ile tam okuma — eski .limit(5000) verinin %96'sını kaçırıyordu.
    const rows = (await fetchAllPlayedAt(userId, {
      columns: 'tracks ( genres )',
      withTrackId: true,
    })) as Array<{ tracks: { genres: string[] | null } | null }>

    if (rows.length === 0) return []

    const counts = new Map<string, number>()
    for (const row of rows) {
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
    // Tam sayfalama — eski .limit(20000) verinin %84'ünü kaçırıyordu, üstelik
    // getHours() sunucu-yerel (UTC) saatti → peak saat 3 saat kayıyordu.
    const rows = (await fetchAllPlayedAt(userId, {
      columns: 'played_at',
    })) as Array<{ played_at: string }>

    if (rows.length === 0) return null

    const buckets = new Array<number>(24).fill(0)
    for (const row of rows) {
      buckets[localHour(row.played_at)] += 1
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
    // Tam sayfalama + Türkiye gün anahtarı. Eski kod .limit(50000) ile kesiyor,
    // toISOString() ile UTC gününe göre grupluyordu → gece dinlemeleri yanlış
    // güne düşüp seriyi bölebiliyordu.
    const rows = (await fetchAllPlayedAt(userId, {
      columns: 'played_at',
      order: true,
    })) as Array<{ played_at: string }>

    if (rows.length === 0) return { longestDays: 0, currentDays: 0 }

    const days = new Set<string>()
    for (const row of rows) {
      days.add(localDayKey(row.played_at))
    }

    const sorted = Array.from(days).sort()
    let longest = 1
    let runLength = 1
    for (let i = 1; i < sorted.length; i++) {
      const prev = new Date(sorted[i - 1])
      const cur = new Date(sorted[i])
      const diffDays = Math.round((cur.getTime() - prev.getTime()) / 86_400_000)
      if (diffDays === 1) {
        runLength += 1
        longest = Math.max(longest, runLength)
      } else {
        runLength = 1
      }
    }

    // Current streak: en son dinlenen gün BUGÜN ya da DÜN ise (gün henüz
    // bitmediği için "bugün dinlemedim" seriyi kırmış sayılmaz), son gündeki
    // ardışık koşuyu geriye doğru say. Aksi halde seri kopmuştur → 0.
    const todayKey = localDayKey(new Date())
    const yesterdayKey = localDayKey(new Date(Date.now() - 86_400_000))
    const lastDay = sorted[sorted.length - 1]
    let currentDays = 0
    if (lastDay === todayKey || lastDay === yesterdayKey) {
      currentDays = 1
      for (let i = sorted.length - 1; i > 0; i--) {
        const prev = new Date(sorted[i - 1])
        const cur = new Date(sorted[i])
        const diffDays = Math.round((cur.getTime() - prev.getTime()) / 86_400_000)
        if (diffDays === 1) currentDays += 1
        else break
      }
    }

    return { longestDays: longest, currentDays }
  } catch {
    return { longestDays: 0, currentDays: 0 }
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
    // Tam sayfalama + Türkiye saati (eski: .limit(20000) + getHours() UTC).
    const rows = (await fetchAllPlayedAt(userId, {
      columns: 'played_at',
    })) as Array<{ played_at: string }>

    if (rows.length === 0) return []

    const buckets = new Array<number>(24).fill(0)
    for (const row of rows) {
      buckets[localHour(row.played_at)] += 1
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
