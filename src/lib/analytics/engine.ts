import 'server-only'

import { createClient } from '@/lib/supabase/server'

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
    const PAGE_SIZE = 10000
    let offset = 0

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

    while (true) {
      let query = supabase
        .from('play_events')
        .select('track_id, raw_track_name, raw_artist_name, ms_played, skipped')
        .eq('user_id', userId)
        .eq('incognito_mode', false)
        .eq('content_type', 'music')
        .neq('skipped', true)
        .gte('ms_played', 5000)
        .lte('played_at', range.to.toISOString())
        .range(offset, offset + PAGE_SIZE - 1)

      if (range.from !== null) {
        query = query.gte('played_at', range.from.toISOString())
      }

      const { data, error } = await query

      if (error || !data) break

      for (const row of data) {
        const key = `${row.raw_track_name ?? ''}|||${row.raw_artist_name ?? ''}`
        const existing = map.get(key)
        if (existing) {
          existing.play_count += 1
          existing.total_ms += row.ms_played ?? 0
        } else {
          map.set(key, {
            track_id: row.track_id ?? null,
            raw_track_name: row.raw_track_name ?? null,
            raw_artist_name: row.raw_artist_name ?? null,
            play_count: 1,
            total_ms: row.ms_played ?? 0,
            skip_count: 0,
          })
        }
      }

      if (data.length < PAGE_SIZE) break
      offset += PAGE_SIZE
    }

    return Array.from(map.values())
      .sort((a, b) => b.play_count - a.play_count)
      .slice(0, limit)
  } catch {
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
    const PAGE_SIZE = 10000
    let offset = 0
    const map = new Map<string, { play_count: number; total_ms: number }>()

    while (true) {
      let query = supabase
        .from('play_events')
        .select('raw_artist_name, ms_played')
        .eq('user_id', userId)
        .eq('incognito_mode', false)
        .eq('content_type', 'music')
        .lte('played_at', range.to.toISOString())
        .range(offset, offset + PAGE_SIZE - 1)

      if (range.from !== null) {
        query = query.gte('played_at', range.from.toISOString())
      }

      const { data, error } = await query

      if (error || !data) break

      for (const row of data) {
        const key = row.raw_artist_name ?? '(Unknown)'
        const existing = map.get(key)
        if (existing) {
          existing.play_count += 1
          existing.total_ms += row.ms_played ?? 0
        } else {
          map.set(key, { play_count: 1, total_ms: row.ms_played ?? 0 })
        }
      }

      if (data.length < PAGE_SIZE) break
      offset += PAGE_SIZE
    }

    return Array.from(map.entries())
      .map(([artist_name, stats]) => ({ artist_name, ...stats }))
      .sort((a, b) => b.play_count - a.play_count)
      .slice(0, limit)
  } catch {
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

    // Fetch in pages of 10k to avoid Supabase 1k default limit
    // For alltime with 100k+ rows this is essential
    const PAGE_SIZE = 10000
    let offset = 0
    let total_ms = 0
    const trackSet = new Set<string>()
    const artistSet = new Set<string>()

    while (true) {
      let query = supabase
        .from('play_events')
        .select('ms_played, raw_track_name, raw_artist_name')
        .eq('user_id', userId)
        .eq('incognito_mode', false)
        .eq('content_type', 'music')
        .neq('skipped', true)
        .gte('ms_played', 5000)
        .lte('played_at', range.to.toISOString())
        .range(offset, offset + PAGE_SIZE - 1)

      if (range.from !== null) {
        query = query.gte('played_at', range.from.toISOString())
      }

      const { data, error } = await query

      if (error || !data) break

      for (const row of data) {
        total_ms += row.ms_played ?? 0
        if (row.raw_artist_name) {
          const trackKey = `${row.raw_track_name ?? ''}|||${row.raw_artist_name ?? ''}`
          trackSet.add(trackKey)
          artistSet.add(row.raw_artist_name)
        }
      }

      if (data.length < PAGE_SIZE) break
      offset += PAGE_SIZE
    }

    return {
      total_ms,
      total_tracks: trackSet.size,
      total_artists: artistSet.size,
      total_playlists: 0,
    }
  } catch {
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
    const PAGE_SIZE = 10000
    let offset = 0
    const hourMap = new Map<number, { play_count: number; total_ms: number }>()

    while (true) {
      let query = supabase
        .from('play_events')
        .select('played_at, ms_played')
        .eq('user_id', userId)
        .eq('incognito_mode', false)
        .eq('content_type', 'music')
        .neq('skipped', true)
        .gte('ms_played', 5000)
        .lte('played_at', range.to.toISOString())
        .range(offset, offset + PAGE_SIZE - 1)

      if (range.from !== null) {
        query = query.gte('played_at', range.from.toISOString())
      }

      const { data, error } = await query

      if (error || !data) break

      for (const row of data) {
        const hour = new Date(row.played_at).getUTCHours()
        const existing = hourMap.get(hour)
        if (existing) {
          existing.play_count += 1
          existing.total_ms += row.ms_played ?? 0
        } else {
          hourMap.set(hour, { play_count: 1, total_ms: row.ms_played ?? 0 })
        }
      }

      if (data.length < PAGE_SIZE) break
      offset += PAGE_SIZE
    }

    return Array.from({ length: 24 }, (_, hour) => ({
      hour,
      play_count: hourMap.get(hour)?.play_count ?? 0,
      total_ms: hourMap.get(hour)?.total_ms ?? 0,
    }))
  } catch {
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

    let query = supabase
      .from('play_events')
      .select('played_at, ms_played')
      .eq('user_id', userId)
      .eq('incognito_mode', false)
      .eq('content_type', 'music')
      .neq('skipped', true)
      .gte('ms_played', 5000)
      .lte('played_at', range.to.toISOString())

    if (range.from !== null) {
      query = query.gte('played_at', range.from.toISOString())
    }

    const { data, error } = await query

    if (error || !data) return buildEmptyWeekdays()

    const weekdayMap = new Map<number, { play_count: number; total_ms: number }>()

    for (const row of data) {
      const weekday = new Date(row.played_at).getUTCDay()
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
  } catch {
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

    let query = supabase
      .from('play_events')
      .select('track_id, raw_track_name, raw_artist_name, ms_played, skipped')
      .eq('user_id', userId)
      .eq('incognito_mode', false)
      .eq('content_type', 'music')
      .eq('skipped', true)
      .lte('played_at', range.to.toISOString())

    if (range.from !== null) {
      query = query.gte('played_at', range.from.toISOString())
    }

    const { data, error } = await query

    if (error || !data) return []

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

    for (const row of data) {
      const key = `${row.raw_track_name ?? ''}|||${row.raw_artist_name ?? ''}`
      const existing = map.get(key)
      if (existing) {
        existing.play_count += 1
        existing.total_ms += row.ms_played ?? 0
        existing.skip_count += 1
      } else {
        map.set(key, {
          track_id: row.track_id ?? null,
          raw_track_name: row.raw_track_name ?? null,
          raw_artist_name: row.raw_artist_name ?? null,
          play_count: 1,
          total_ms: row.ms_played ?? 0,
          skip_count: 1,
        })
      }
    }

    return Array.from(map.values())
      .sort((a, b) => b.skip_count - a.skip_count)
      .slice(0, limit)
  } catch {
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
  } catch {
    return []
  }
}

// ---------------------------------------------------------------------------
// getDashboardStats — all-time summary for dashboard homepage
// ---------------------------------------------------------------------------

export interface DashboardStats {
  uniqueTracks: number
  uniqueArtists: number
  favoriteGenre: string | null
  totalMinutes: number
}

export async function getDashboardStats(userId: string): Promise<DashboardStats> {
  const empty: DashboardStats = {
    uniqueTracks: 0,
    uniqueArtists: 0,
    favoriteGenre: null,
    totalMinutes: 0,
  }

  try {
    const supabase = await createClient()

    const [eventsResp, genreResp] = await Promise.all([
      supabase
        .from('play_events')
        .select('raw_track_name, raw_artist_name, ms_played')
        .eq('user_id', userId)
        .eq('incognito_mode', false)
        .eq('content_type', 'music'),
      supabase
        .from('tracks')
        .select('genres')
        .not('genres', 'is', null),
    ])

    if (!eventsResp.data) return empty

    const trackSet = new Set<string>()
    const artistSet = new Set<string>()
    let totalMs = 0

    for (const row of eventsResp.data) {
      if (row.raw_track_name) trackSet.add(row.raw_track_name)
      if (row.raw_artist_name) artistSet.add(row.raw_artist_name)
      totalMs += row.ms_played ?? 0
    }

    // Most common genre from tracks table
    let favoriteGenre: string | null = null
    if (genreResp.data && genreResp.data.length > 0) {
      const genreCounts = new Map<string, number>()
      for (const row of genreResp.data) {
        const genres = row.genres as string[] | null
        if (!genres) continue
        for (const g of genres) {
          genreCounts.set(g, (genreCounts.get(g) ?? 0) + 1)
        }
      }
      let maxCount = 0
      for (const [genre, count] of genreCounts) {
        if (count > maxCount) {
          maxCount = count
          favoriteGenre = genre
        }
      }
    }

    return {
      uniqueTracks: trackSet.size,
      uniqueArtists: artistSet.size,
      favoriteGenre,
      totalMinutes: Math.round(totalMs / 60000),
    }
  } catch {
    return empty
  }
}

// ---------------------------------------------------------------------------
// getRecentActivity — last N play events for dashboard feed
// ---------------------------------------------------------------------------

export interface RecentPlay {
  raw_track_name: string | null
  raw_artist_name: string | null
  played_at: string
  source: string | null
}

export async function getRecentActivity(userId: string, limit = 3): Promise<RecentPlay[]> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('play_events')
      .select('raw_track_name, raw_artist_name, played_at, source')
      .eq('user_id', userId)
      .eq('content_type', 'music')
      .order('played_at', { ascending: false })
      .limit(limit)

    if (error || !data) return []
    return data
  } catch {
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
    const PAGE_SIZE = 10000
    let offset = 0
    const sourceMap = new Map<string, number>()
    let total = 0

    while (true) {
      let query = supabase
        .from('play_events')
        .select('source')
        .eq('user_id', userId)
        .eq('incognito_mode', false)
        .eq('content_type', 'music')
        .neq('skipped', true)
        .gte('ms_played', 5000)
        .lte('played_at', range.to.toISOString())
        .range(offset, offset + PAGE_SIZE - 1)

      if (range.from !== null) {
        query = query.gte('played_at', range.from.toISOString())
      }

      const { data, error } = await query

      if (error || !data) break

      for (const row of data) {
        const src = row.source ?? 'unknown'
        sourceMap.set(src, (sourceMap.get(src) ?? 0) + 1)
        total += 1
      }

      if (data.length < PAGE_SIZE) break
      offset += PAGE_SIZE
    }

    if (total === 0) return []

    return Array.from(sourceMap.entries()).map(([source, play_count]) => ({
      source,
      play_count,
      percentage: Math.round((play_count / total) * 10000) / 100,
    }))
  } catch {
    return []
  }
}
