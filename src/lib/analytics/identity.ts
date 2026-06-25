import 'server-only'

import { createClient } from '@/lib/supabase/server'

// ---------------------------------------------------------------------------
// Type definitions
// ---------------------------------------------------------------------------

export interface GenreDistribution {
  available: boolean
  genres: Array<{ genre: string; percentage: number; track_count: number }>
}

export interface ChronotypeSummary {
  available: boolean
  label: string
  peakHour: number
  peakHourLabel: string
  hourlyData: Array<{ hour: number; play_count: number }>
}

export interface LoyalArtist {
  artist_name: string
  play_count: number
  total_ms: number
  years_active: string
}

export interface EraShift {
  available: boolean
  years: Array<{
    year: number
    top_artist: string
    top_genre: string | null
  }>
}

// ---------------------------------------------------------------------------
// Internal types for raw query rows
// ---------------------------------------------------------------------------

interface PlayEventWithTrack {
  raw_artist_name: string | null
  track_id: string | null
  tracks: { genres: string[] | null } | null
}

interface PlayEventForChrono {
  played_at: string
}

interface PlayEventForLoyal {
  raw_artist_name: string | null
  ms_played: number | null
  played_at: string
}

interface PlayEventForEra {
  played_at: string
  raw_artist_name: string | null
}

interface ArtistGenreRow {
  artist_name: string
  genres: string[] | null
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function chronotypeLabel(peakHour: number): string {
  if (peakHour >= 22 || peakHour <= 5) return 'Gece Dinleyicisi'
  if (peakHour >= 6 && peakHour <= 11) return 'Sabah Dinleyicisi'
  if (peakHour >= 12 && peakHour <= 16) return 'Öğle Dinleyicisi'
  return 'Akşam Dinleyicisi'
}

function formatHourLabel(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`
}

/**
 * Batch-fetch genres for a set of artist names from the artist_genres table.
 * Returns a Map<artistName, string[]>. One single DB query instead of N queries.
 */
async function batchFetchArtistGenres(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: Awaited<ReturnType<typeof createClient>>,
  artistNames: string[]
): Promise<Map<string, string[]>> {
  const result = new Map<string, string[]>()
  if (artistNames.length === 0) return result

  try {
    const { data } = await (supabase as unknown as {
      from: (table: string) => {
        select: (cols: string) => {
          in: (col: string, vals: string[]) => Promise<{ data: ArtistGenreRow[] | null; error: unknown }>
        }
      }
    })
      .from('artist_genres')
      .select('artist_name, genres')
      .in('artist_name', artistNames)

    if (data) {
      for (const row of data) {
        if (row.artist_name && Array.isArray(row.genres) && row.genres.length > 0) {
          result.set(row.artist_name, row.genres)
        }
      }
    }
  } catch {
    // artist_genres table may not exist yet — silently return empty
  }

  return result
}

// ---------------------------------------------------------------------------
// getGenreDistribution
// ---------------------------------------------------------------------------

export async function getGenreDistribution(
  userId: string
): Promise<GenreDistribution> {
  const empty: GenreDistribution = { available: false, genres: [] }

  try {
    const supabase = await createClient()

    // Paginate to avoid 1000-row default limit
    const PAGE_SIZE = 10000
    let offset = 0
    const allRows: PlayEventWithTrack[] = []

    while (true) {
      const { data: playData, error: playError } = await supabase
        .from('play_events')
        .select('raw_artist_name, track_id, tracks(genres)')
        .eq('user_id', userId)
        .eq('incognito_mode', false)
        .eq('content_type', 'music')
        .not('track_id', 'is', null)
        .range(offset, offset + PAGE_SIZE - 1)

      if (playError || !playData) break
      allRows.push(...(playData as unknown as PlayEventWithTrack[]))
      if (playData.length < PAGE_SIZE) break
      offset += PAGE_SIZE
    }

    if (allRows.length < 10) return empty

    const rows = allRows

    // Collect artists that have no track genres — batch fetch those
    const artistsNeedingGenres = new Set<string>()
    for (const row of rows) {
      const hasTrackGenres =
        Array.isArray(row.tracks?.genres) && (row.tracks?.genres?.length ?? 0) > 0
      if (!hasTrackGenres && row.raw_artist_name) {
        artistsNeedingGenres.add(row.raw_artist_name)
      }
    }

    // Single batch query instead of N individual queries
    const artistGenreMap = await batchFetchArtistGenres(supabase, Array.from(artistsNeedingGenres))

    const genreCount = new Map<string, number>()
    let hasAnyGenre = false

    for (const row of rows) {
      const trackGenres: string[] =
        Array.isArray(row.tracks?.genres) && (row.tracks?.genres?.length ?? 0) > 0
          ? (row.tracks!.genres as string[])
          : []

      const genres =
        trackGenres.length > 0
          ? trackGenres
          : (row.raw_artist_name ? (artistGenreMap.get(row.raw_artist_name) ?? []) : [])

      if (genres.length > 0) {
        hasAnyGenre = true
        for (const g of genres) {
          genreCount.set(g, (genreCount.get(g) ?? 0) + 1)
        }
      }
    }

    if (!hasAnyGenre) return empty

    const totalGenreOccurrences = Array.from(genreCount.values()).reduce(
      (sum, c) => sum + c,
      0
    )

    const genres = Array.from(genreCount.entries())
      .map(([genre, track_count]) => ({
        genre,
        track_count,
        percentage:
          Math.round((track_count / totalGenreOccurrences) * 10000) / 100,
      }))
      .sort((a, b) => b.track_count - a.track_count)
      .slice(0, 6)

    return { available: true, genres }
  } catch {
    return empty
  }
}

// ---------------------------------------------------------------------------
// getChronotype
// ---------------------------------------------------------------------------

export async function getChronotype(userId: string): Promise<ChronotypeSummary> {
  const empty: ChronotypeSummary = {
    available: false,
    label: '',
    peakHour: 0,
    peakHourLabel: '00:00',
    hourlyData: [],
  }

  try {
    const supabase = await createClient()

    const PAGE_SIZE = 10000
    let offset = 0
    const allRows: PlayEventForChrono[] = []

    while (true) {
      const { data, error } = await supabase
        .from('play_events')
        .select('played_at')
        .eq('user_id', userId)
        .eq('incognito_mode', false)
        .eq('content_type', 'music')
        .range(offset, offset + PAGE_SIZE - 1)

      if (error || !data) break
      allRows.push(...(data as unknown as PlayEventForChrono[]))
      if (data.length < PAGE_SIZE) break
      offset += PAGE_SIZE
    }

    if (allRows.length < 20) return empty

    const rows = allRows
    const hourMap = new Map<number, number>()

    for (const row of rows) {
      const hour = new Date(row.played_at).getUTCHours()
      hourMap.set(hour, (hourMap.get(hour) ?? 0) + 1)
    }

    const hourlyData = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      play_count: hourMap.get(hour) ?? 0,
    }))

    let peakHour = 0
    let peakCount = 0
    for (const { hour, play_count } of hourlyData) {
      if (play_count > peakCount) {
        peakCount = play_count
        peakHour = hour
      }
    }

    const label = chronotypeLabel(peakHour)

    return {
      available: true,
      label,
      peakHour,
      peakHourLabel: formatHourLabel(peakHour),
      hourlyData,
    }
  } catch {
    return empty
  }
}

// ---------------------------------------------------------------------------
// getLoyalArtists
// ---------------------------------------------------------------------------

export async function getLoyalArtists(
  userId: string,
  limit = 5
): Promise<LoyalArtist[]> {
  try {
    const supabase = await createClient()

    const PAGE_SIZE = 10000
    let offset = 0
    const allRows: PlayEventForLoyal[] = []

    while (true) {
      const { data, error } = await supabase
        .from('play_events')
        .select('raw_artist_name, ms_played, played_at')
        .eq('user_id', userId)
        .eq('incognito_mode', false)
        .eq('content_type', 'music')
        .range(offset, offset + PAGE_SIZE - 1)

      if (error || !data) break
      allRows.push(...(data as unknown as PlayEventForLoyal[]))
      if (data.length < PAGE_SIZE) break
      offset += PAGE_SIZE
    }

    if (allRows.length === 0) return []

    const rows = allRows

    const artistMap = new Map<
      string,
      { play_count: number; total_ms: number; minYear: number; maxYear: number }
    >()

    for (const row of rows) {
      const artistName = row.raw_artist_name ?? '(Unknown)'
      const year = new Date(row.played_at).getUTCFullYear()
      const ms = row.ms_played ?? 0

      const existing = artistMap.get(artistName)
      if (existing) {
        existing.play_count += 1
        existing.total_ms += ms
        if (year < existing.minYear) existing.minYear = year
        if (year > existing.maxYear) existing.maxYear = year
      } else {
        artistMap.set(artistName, {
          play_count: 1,
          total_ms: ms,
          minYear: year,
          maxYear: year,
        })
      }
    }

    const loyalArtists: LoyalArtist[] = []

    for (const [artist_name, stats] of artistMap.entries()) {
      if (stats.maxYear <= stats.minYear) continue

      const years_active =
        stats.minYear === stats.maxYear
          ? String(stats.minYear)
          : `${stats.minYear}–${stats.maxYear}`

      loyalArtists.push({
        artist_name,
        play_count: stats.play_count,
        total_ms: stats.total_ms,
        years_active,
      })
    }

    return loyalArtists
      .sort((a, b) => b.play_count - a.play_count)
      .slice(0, limit)
  } catch {
    return []
  }
}

// ---------------------------------------------------------------------------
// getEraShift
// ---------------------------------------------------------------------------

export async function getEraShift(userId: string): Promise<EraShift> {
  const empty: EraShift = { available: false, years: [] }

  try {
    const supabase = await createClient()

    const PAGE_SIZE = 10000
    let offset = 0
    const allRows: PlayEventForEra[] = []

    while (true) {
      const { data, error } = await supabase
        .from('play_events')
        .select('played_at, raw_artist_name')
        .eq('user_id', userId)
        .eq('incognito_mode', false)
        .eq('content_type', 'music')
        .range(offset, offset + PAGE_SIZE - 1)

      if (error || !data) break
      allRows.push(...(data as unknown as PlayEventForEra[]))
      if (data.length < PAGE_SIZE) break
      offset += PAGE_SIZE
    }

    if (allRows.length === 0) return empty

    const rows = allRows

    const yearArtistMap = new Map<string, Map<string, number>>()

    for (const row of rows) {
      const year = String(new Date(row.played_at).getUTCFullYear())
      const artist = row.raw_artist_name ?? '(Unknown)'

      let artistMap = yearArtistMap.get(year)
      if (!artistMap) {
        artistMap = new Map<string, number>()
        yearArtistMap.set(year, artistMap)
      }
      artistMap.set(artist, (artistMap.get(artist) ?? 0) + 1)
    }

    if (yearArtistMap.size < 2) return empty

    // Find top artist per year
    const topArtistsByYear: { year: number; topArtist: string }[] = []
    for (const [yearStr, artistMap] of yearArtistMap.entries()) {
      let topArtist = ''
      let topCount = 0
      for (const [artist, count] of artistMap.entries()) {
        if (count > topCount) {
          topCount = count
          topArtist = artist
        }
      }
      topArtistsByYear.push({ year: parseInt(yearStr, 10), topArtist })
    }

    // Batch-fetch genres for all top artists in one query
    const uniqueTopArtists = [...new Set(topArtistsByYear.map((r) => r.topArtist).filter(Boolean))]
    const artistGenreMap = await batchFetchArtistGenres(supabase, uniqueTopArtists)

    const yearResults = topArtistsByYear.map(({ year, topArtist }) => ({
      year,
      top_artist: topArtist,
      top_genre: artistGenreMap.get(topArtist)?.[0] ?? null,
    }))

    yearResults.sort((a, b) => a.year - b.year)

    return { available: true, years: yearResults }
  } catch {
    return empty
  }
}
