import 'server-only'

import { createClient } from '@/lib/supabase/server'
import { localWeekday } from '@/lib/analytics/timezone'

// ---------------------------------------------------------------------------
// Period types & date range helper
// ---------------------------------------------------------------------------

export type Period = 'week' | 'month' | 'year' | 'alltime'

export interface DateRange {
  from: Date | null
  to: Date
}

export function getDateRange(period: Period): DateRange {
  const to = new Date()
  if (period === 'alltime') {
    return { from: null, to }
  }
  const from = new Date(to)
  if (period === 'week') {
    from.setUTCDate(from.getUTCDate() - 7)
  } else if (period === 'month') {
    from.setUTCMonth(from.getUTCMonth() - 1)
  } else {
    // year
    from.setUTCFullYear(from.getUTCFullYear() - 1)
  }
  return { from, to }
}

// ---------------------------------------------------------------------------
// Return types
// ---------------------------------------------------------------------------

export interface TopTrack {
  track_id: string | null
  raw_track_name: string | null
  raw_artist_name: string | null
  play_count: number
  total_ms: number
  skip_count: number
}

export interface TopArtist {
  artist_name: string
  play_count: number
  total_ms: number
}

export interface ListeningTimeSummary {
  total_ms: number
  total_tracks: number
  total_artists: number
  total_playlists: number
}

export interface HourlyPattern {
  hour: number // 0-23
  play_count: number
  total_ms: number
}

export interface WeekdayPattern {
  weekday: number // 0=Sunday, 6=Saturday
  play_count: number
  total_ms: number
}

export interface PlatformBreakdown {
  source: string
  play_count: number
  percentage: number
}

export interface ObsessionTrack extends TopTrack {
  streak_days: number
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function buildEmptyHours(): HourlyPattern[] {
  return Array.from({ length: 24 }, (_, hour) => ({
    hour,
    play_count: 0,
    total_ms: 0,
  }))
}

function buildEmptyWeekdays(): WeekdayPattern[] {
  return Array.from({ length: 7 }, (_, weekday) => ({
    weekday,
    play_count: 0,
    total_ms: 0,
  }))
}

// ---------------------------------------------------------------------------
// getTopTracks
// ---------------------------------------------------------------------------

export async function getTopTracks(
  userId: string,
  period: Period,
  limit = 5
): Promise<TopTrack[]> {
  try {
    const supabase = await createClient()
    const range = getDateRange(period)

    const { data, error } = await supabase.rpc('recap_top_tracks', {
      p_user_id: userId,
      p_from: range.from?.toISOString() ?? undefined,
      p_to: range.to.toISOString(),
      p_limit: limit,
    })

    if (error || !data) return []

    // Yeni şema: RPC `title`/`artist_name` döndürür (eski `raw_track_name` kaldırıldı).
    // UI sözleşmesi raw_track_name/raw_artist_name bekliyor → burada map ederiz.
    return (data as Array<{
      track_id: string | null
      title: string | null
      artist_name: string | null
      play_count: number
      total_ms: number
      skip_count: number
    }>).map((row) => ({
      track_id: row.track_id ?? null,
      raw_track_name: row.title ?? null,
      raw_artist_name: row.artist_name ?? null,
      play_count: Number(row.play_count),
      total_ms: Number(row.total_ms),
      skip_count: Number(row.skip_count),
    }))
  } catch (err) {
    // S4: hata yutulmasın — Vercel loglarında görünür olsun
    console.error('[analytics] getTopTracks başarısız — boş/varsayılan veri döndü:', err)
    return []
  }
}

// ---------------------------------------------------------------------------
// getTopArtists
// ---------------------------------------------------------------------------

export async function getTopArtists(
  userId: string,
  period: Period,
  limit = 5
): Promise<TopArtist[]> {
  try {
    const supabase = await createClient()
    const range = getDateRange(period)

    const { data, error } = await supabase.rpc('recap_top_artists', {
      p_user_id: userId,
      p_from: range.from?.toISOString() ?? undefined,
      p_to: range.to.toISOString(),
      p_limit: limit,
    })

    if (error || !data) return []

    return (data as Array<{ artist_name: string; play_count: number; total_ms: number }>).map((row) => ({
      artist_name: row.artist_name,
      play_count: Number(row.play_count),
      total_ms: Number(row.total_ms),
    }))
  } catch (err) {
    // S4: hata yutulmasın — Vercel loglarında görünür olsun
    console.error('[analytics] getTopArtists başarısız — boş/varsayılan veri döndü:', err)
    return []
  }
}

// ---------------------------------------------------------------------------
// getTotalListeningTime
// ---------------------------------------------------------------------------

export async function getTotalListeningTime(
  userId: string,
  period: Period
): Promise<ListeningTimeSummary> {
  const zero: ListeningTimeSummary = {
    total_ms: 0,
    total_tracks: 0,
    total_artists: 0,
    total_playlists: 0,
  }

  try {
    const supabase = await createClient()
    const range = getDateRange(period)

    const { data, error } = await supabase.rpc('recap_listening_summary', {
      p_user_id: userId,
      p_from: range.from?.toISOString() ?? undefined,
      p_to: range.to.toISOString(),
    })

    if (error || !data || data.length === 0) return zero

    const row = data[0]
    return {
      total_ms: Number(row.total_ms),
      total_tracks: Number(row.total_tracks),
      total_artists: Number(row.total_artists),
      total_playlists: 0,
    }
  } catch (err) {
    // S4: hata yutulmasın — Vercel loglarında görünür olsun
    console.error('[analytics] getTotalListeningTime başarısız — boş/varsayılan veri döndü:', err)
    return zero
  }
}

// ---------------------------------------------------------------------------
// getHourlyPattern — always returns 24 entries
// ---------------------------------------------------------------------------

export async function getHourlyPattern(
  userId: string,
  period: Period
): Promise<HourlyPattern[]> {
  try {
    const supabase = await createClient()
    const range = getDateRange(period)

    const { data, error } = await supabase.rpc('recap_hourly_pattern', {
      p_user_id: userId,
      p_from: range.from?.toISOString() ?? undefined,
      p_to: range.to.toISOString(),
    })

    if (error || !data) return buildEmptyHours()

    return (data as Array<{ hour: number; play_count: number; total_ms: number }>).map((row) => ({
      hour: row.hour,
      play_count: Number(row.play_count),
      total_ms: Number(row.total_ms),
    }))
  } catch (err) {
    // S4: hata yutulmasın — Vercel loglarında görünür olsun
    console.error('[analytics] getHourlyPattern başarısız — boş/varsayılan veri döndü:', err)
    return buildEmptyHours()
  }
}

// ---------------------------------------------------------------------------
// getWeekdayPattern
// ---------------------------------------------------------------------------

export async function getWeekdayPattern(
  userId: string,
  period: Period
): Promise<WeekdayPattern[]> {
  try {
    const supabase = await createClient()
    const range = getDateRange(period)

    // play_events yalnızca müzik (podcast'ler ayrı tabloda) → content_type filtresi yok.
    // Sayfalama: varsayılan 1000-satır limitini aşmak için tüm sayfalar okunur
    // (aksi halde haftalık desen yalnızca ilk 1000 kayıttan hesaplanırdı).
    const PAGE_SIZE = 10000
    let offset = 0
    const allRows: Array<{ played_at: string; ms_played: number | null }> = []

    while (true) {
      let query = supabase
        .from('play_events')
        .select('played_at, ms_played')
        .eq('user_id', userId)
        .eq('incognito_mode', false)
        .neq('skipped', true)
        .gte('ms_played', 5000)
        .lte('played_at', range.to.toISOString())
        .range(offset, offset + PAGE_SIZE - 1)

      if (range.from !== null) {
        query = query.gte('played_at', range.from.toISOString())
      }

      const { data, error } = await query
      if (error || !data) break
      allRows.push(...(data as Array<{ played_at: string; ms_played: number | null }>))
      if (data.length < PAGE_SIZE) break
      offset += PAGE_SIZE
    }

    if (allRows.length === 0) return buildEmptyWeekdays()

    const weekdayMap = new Map<number, { play_count: number; total_ms: number }>()

    for (const row of allRows) {
      const weekday = localWeekday(row.played_at)
      const existing = weekdayMap.get(weekday)
      if (existing) {
        existing.play_count += 1
        existing.total_ms += row.ms_played ?? 0
      } else {
        weekdayMap.set(weekday, { play_count: 1, total_ms: row.ms_played ?? 0 })
      }
    }

    return Array.from({ length: 7 }, (_, weekday) => ({
      weekday,
      play_count: weekdayMap.get(weekday)?.play_count ?? 0,
      total_ms: weekdayMap.get(weekday)?.total_ms ?? 0,
    }))
  } catch (err) {
    // S4: hata yutulmasın — Vercel loglarında görünür olsun
    console.error('[analytics] getWeekdayPattern başarısız — boş/varsayılan veri döndü:', err)
    return buildEmptyWeekdays()
  }
}

// ---------------------------------------------------------------------------
// getMostSkippedTracks
// ---------------------------------------------------------------------------

export async function getMostSkippedTracks(
  userId: string,
  period: Period,
  limit = 5
): Promise<TopTrack[]> {
  try {
    const supabase = await createClient()
    const range = getDateRange(period)

    // Yeni şema: play_events sadece track_id tutar (raw_* kaldırıldı). İsim/sanatçı
    // tracks tablosundan JOIN ile gelir. play_events zaten yalnızca müzik
    // (podcast'ler podcast_events tablosunda) → content_type filtresi gerekmez.
    let query = supabase
      .from('play_events')
      .select('track_id, ms_played, skipped, tracks(title, artists)')
      .eq('user_id', userId)
      .eq('incognito_mode', false)
      .eq('skipped', true)
      .lte('played_at', range.to.toISOString())

    if (range.from !== null) {
      query = query.gte('played_at', range.from.toISOString())
    }

    const { data, error } = await query

    if (error || !data) return []

    type SkippedRow = {
      track_id: string | null
      ms_played: number | null
      tracks: { title: string | null; artists: string[] | null } | null
    }

    const map = new Map<
      string,
      {
        track_id: string | null
        raw_track_name: string | null
        raw_artist_name: string | null
        play_count: number
        total_ms: number
        skip_count: number
      }
    >()

    for (const row of data as unknown as SkippedRow[]) {
      const title = row.tracks?.title ?? null
      const artist = row.tracks?.artists?.[0] ?? null
      const key = row.track_id ?? `${title ?? ''}|||${artist ?? ''}`
      const existing = map.get(key)
      if (existing) {
        existing.play_count += 1
        existing.total_ms += row.ms_played ?? 0
        existing.skip_count += 1
      } else {
        map.set(key, {
          track_id: row.track_id ?? null,
          raw_track_name: title,
          raw_artist_name: artist,
          play_count: 1,
          total_ms: row.ms_played ?? 0,
          skip_count: 1,
        })
      }
    }

    return Array.from(map.values())
      .sort((a, b) => b.skip_count - a.skip_count)
      .slice(0, limit)
  } catch (err) {
    // S4: hata yutulmasın — Vercel loglarında görünür olsun
    console.error('[analytics] getMostSkippedTracks başarısız — boş/varsayılan veri döndü:', err)
    return []
  }
}

// ---------------------------------------------------------------------------
// getObsessionTracks
// ---------------------------------------------------------------------------

export async function getObsessionTracks(
  userId: string,
  period: Period,
  limit = 5
): Promise<ObsessionTrack[]> {
  try {
    const tracks = await getTopTracks(userId, period, 50)
    return tracks
      .filter((t) => t.play_count >= 10)
      .slice(0, limit)
      .map((t) => ({ ...t, streak_days: 0 }))
  } catch (err) {
    // S4: hata yutulmasın — Vercel loglarında görünür olsun
    console.error('[analytics] getObsessionTracks başarısız — boş/varsayılan veri döndü:', err)
    return []
  }
}

// ---------------------------------------------------------------------------
// getDashboardStats — all-time summary for dashboard homepage
// ---------------------------------------------------------------------------

export interface GenreCount {
  genre: string
  count: number
}

export interface DashboardStats {
  uniqueTracks: number
  uniqueArtists: number
  favoriteGenre: string | null
  /** Tüm zamanlar tür dağılımı, en çoktan aza — favoriteGenre = topGenres[0].
   *  Efendim'in notu (2026-07-17): "favori tür" tekil değeri "8000 track,
   *  2566 sanatçı dinledim ama tür sayısını göremiyorum" hissi veriyordu. */
  topGenres: GenreCount[]
  totalMinutes: number
}

export async function getDashboardStats(userId: string): Promise<DashboardStats> {
  const empty: DashboardStats = {
    uniqueTracks: 0,
    uniqueArtists: 0,
    favoriteGenre: null,
    topGenres: [],
    totalMinutes: 0,
  }

  try {
    const supabase = await createClient()

    // Yeni şema: özet sayımlar IDOR-korumalı RPC ile (tracks JOIN içeride yapılır).
    // raw_* kolonları kaldırıldığı için play_events'i doğrudan saymak yerine RPC kullanılır.
    // Favori tür: KULLANICININ dinlediği türlerden (eskiden user_id filtresiz global
    // tracks kataloğundan alınıyordu → çok kullanıcıda başkalarının müziğiyle kirlenir).
    const summaryResp = await supabase.rpc('recap_listening_summary', {
      p_user_id: userId,
      p_from: undefined,
      p_to: new Date().toISOString(),
    })

    const summary = summaryResp.data?.[0]
    if (!summary) return empty

    const PAGE_SIZE = 10000
    let offset = 0
    const genreRows: Array<{ tracks: { genres: string[] | null } | null }> = []

    while (true) {
      const genrePage = await supabase
        .from('play_events')
        .select('tracks ( genres )')
        .eq('user_id', userId)
        .eq('incognito_mode', false)
        .not('track_id', 'is', null)
        .range(offset, offset + PAGE_SIZE - 1)

      if (genrePage.error || !genrePage.data) break
      genreRows.push(...(genrePage.data as unknown as Array<{ tracks: { genres: string[] | null } | null }>))
      if (genrePage.data.length < PAGE_SIZE) break
      offset += PAGE_SIZE
    }

    // Tür dağılımı (kullanıcının play_events → tracks.genres birincil türü).
    // Favori tür = en çok dinlenen (topGenres[0]); tüm dağılım da döndürülür.
    let favoriteGenre: string | null = null
    let topGenres: GenreCount[] = []
    if (genreRows.length > 0) {
      const genreCounts = new Map<string, number>()
      for (const row of genreRows) {
        const genres = row.tracks?.genres ?? null
        if (!genres || genres.length === 0) continue
        // Birincil tür (çok türlü şarkıda ilk) — dağılım tutarlılığı için.
        const primary = genres[0]
        genreCounts.set(primary, (genreCounts.get(primary) ?? 0) + 1)
      }
      topGenres = Array.from(genreCounts.entries())
        .map(([genre, count]) => ({ genre, count }))
        .sort((a, b) => b.count - a.count)
      favoriteGenre = topGenres[0]?.genre ?? null
    }

    return {
      uniqueTracks: Number(summary.total_tracks),
      uniqueArtists: Number(summary.total_artists),
      favoriteGenre,
      topGenres,
      totalMinutes: Math.round(Number(summary.total_ms) / 60000),
    }
  } catch (err) {
    // S4: hata yutulmasın — Vercel loglarında görünür olsun
    console.error('[analytics] getDashboardStats başarısız — boş/varsayılan veri döndü:', err)
    return empty
  }
}

// ---------------------------------------------------------------------------
// getRecentActivity — last N play events for dashboard feed
// ---------------------------------------------------------------------------

export interface RecentPlay {
  track_id: string | null
  raw_track_name: string | null
  raw_artist_name: string | null
  played_at: string
  source: string | null
}

export async function getRecentActivity(userId: string, limit = 3): Promise<RecentPlay[]> {
  try {
    const supabase = await createClient()
    // Yeni şema: isim/sanatçı tracks JOIN'inden gelir (raw_* kaldırıldı).
    // track_id de alınır → dashboard'da gerçek kapak görseli çekmek için.
    const { data, error } = await supabase
      .from('play_events')
      .select('played_at, source, track_id, tracks(title, artists)')
      .eq('user_id', userId)
      .order('played_at', { ascending: false })
      .limit(limit)

    if (error || !data) return []

    type RecentRow = {
      played_at: string
      source: string | null
      track_id: string | null
      tracks: { title: string | null; artists: string[] | null } | null
    }

    return (data as unknown as RecentRow[]).map((row) => ({
      track_id: row.track_id,
      raw_track_name: row.tracks?.title ?? null,
      raw_artist_name: row.tracks?.artists?.[0] ?? null,
      played_at: row.played_at,
      source: row.source,
    }))
  } catch (err) {
    // S4: hata yutulmasın — Vercel loglarında görünür olsun
    console.error('[analytics] getRecentActivity başarısız — boş/varsayılan veri döndü:', err)
    return []
  }
}

// ---------------------------------------------------------------------------
// getPlatformBreakdown
// ---------------------------------------------------------------------------

export async function getPlatformBreakdown(
  userId: string,
  period: Period
): Promise<PlatformBreakdown[]> {
  try {
    const supabase = await createClient()
    const range = getDateRange(period)

    const { data, error } = await supabase.rpc('recap_platform_breakdown', {
      p_user_id: userId,
      p_from: range.from?.toISOString() ?? undefined,
      p_to: range.to.toISOString(),
    })

    if (error || !data) return []

    return (data as Array<{ source: string; play_count: number; percentage: number }>).map((row) => ({
      source: row.source,
      play_count: Number(row.play_count),
      percentage: Number(row.percentage),
    }))
  } catch (err) {
    // S4: hata yutulmasın — Vercel loglarında görünür olsun
    console.error('[analytics] getPlatformBreakdown başarısız — boş/varsayılan veri döndü:', err)
    return []
  }
}
