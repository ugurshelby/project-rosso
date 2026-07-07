import 'server-only'

import { createClient } from '@/lib/supabase/server'
import { localHour, localYear } from '@/lib/analytics/timezone'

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
  distinct_years: number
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
  track_id: string | null
  tracks: { artists: string[] | null; genres: string[] | null } | null
}

interface PlayEventForChrono {
  played_at: string
}

interface PlayEventForLoyal {
  ms_played: number | null
  played_at: string
  tracks: { artists: string[] | null } | null
}

interface PlayEventForEra {
  played_at: string
  tracks: { artists: string[] | null; genres: string[] | null } | null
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
        .select('track_id, tracks(artists, genres)')
        .eq('user_id', userId)
        .eq('incognito_mode', false)
        .not('track_id', 'is', null)
        .range(offset, offset + PAGE_SIZE - 1)

      if (playError || !playData) break
      allRows.push(...(playData as unknown as PlayEventWithTrack[]))
      if (playData.length < PAGE_SIZE) break
      offset += PAGE_SIZE
    }

    if (allRows.length < 10) return empty

    const rows = allRows

    // Yeni şema: genre artık yalnızca tracks.genres'te (artist_genres tablosu kaldırıldı).
    const genreCount = new Map<string, number>()
    let hasAnyGenre = false

    for (const row of rows) {
      const genres: string[] =
        Array.isArray(row.tracks?.genres) && (row.tracks?.genres?.length ?? 0) > 0
          ? (row.tracks!.genres as string[])
          : []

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
      const hour = localHour(row.played_at)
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
        .select('ms_played, played_at, tracks(artists)')
        .eq('user_id', userId)
        .eq('incognito_mode', false)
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
      { play_count: number; total_ms: number; minYear: number; maxYear: number; years: Set<number> }
    >()

    for (const row of rows) {
      const artistName = row.tracks?.artists?.[0] ?? '(Unknown)'
      const year = localYear(row.played_at)
      const ms = row.ms_played ?? 0

      const existing = artistMap.get(artistName)
      if (existing) {
        existing.play_count += 1
        existing.total_ms += ms
        existing.years.add(year)
        if (year < existing.minYear) existing.minYear = year
        if (year > existing.maxYear) existing.maxYear = year
      } else {
        artistMap.set(artistName, {
          play_count: 1,
          total_ms: ms,
          minYear: year,
          maxYear: year,
          years: new Set([year]),
        })
      }
    }

    // Sadakat = yıllara yayılma. "En çok dinlenen"den farkı: bir sanatçının
    // kaç FARKLI yıl dinlendiği asıl sinyal; dinleme sayısı ikincil (log ile
    // yumuşatılır ki tek yıl patlaması çok yıllı bağlılığı ezmesin).
    // skor = distinct_years × log10(play_count + 1)
    const loyalArtists: Array<LoyalArtist & { _score: number }> = []

    for (const [artist_name, stats] of artistMap.entries()) {
      const distinct_years = stats.years.size
      // En az 2 farklı yıl dinlenmiş olmalı (tek yıllık = sadakat değil).
      if (distinct_years < 2) continue

      const years_active =
        stats.minYear === stats.maxYear
          ? String(stats.minYear)
          : `${stats.minYear}–${stats.maxYear}`

      const score = distinct_years * Math.log10(stats.play_count + 1)

      loyalArtists.push({
        artist_name,
        play_count: stats.play_count,
        total_ms: stats.total_ms,
        years_active,
        distinct_years,
        _score: score,
      })
    }

    return loyalArtists
      .sort((a, b) => b._score - a._score)
      .slice(0, limit)
      .map(({ _score, ...rest }) => {
        void _score
        return rest
      })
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
        .select('played_at, tracks(artists, genres)')
        .eq('user_id', userId)
        .eq('incognito_mode', false)
        .range(offset, offset + PAGE_SIZE - 1)

      if (error || !data) break
      allRows.push(...(data as unknown as PlayEventForEra[]))
      if (data.length < PAGE_SIZE) break
      offset += PAGE_SIZE
    }

    if (allRows.length === 0) return empty

    const rows = allRows

    const yearArtistMap = new Map<string, Map<string, number>>()
    // Sanatçı → en sık görülen genre (tracks.genres'ten, artist_genres kaldırıldı)
    const artistGenreMap = new Map<string, string>()

    for (const row of rows) {
      const year = String(localYear(row.played_at))
      const artist = row.tracks?.artists?.[0] ?? '(Unknown)'

      let artistMap = yearArtistMap.get(year)
      if (!artistMap) {
        artistMap = new Map<string, number>()
        yearArtistMap.set(year, artistMap)
      }
      artistMap.set(artist, (artistMap.get(artist) ?? 0) + 1)

      const trackGenres = row.tracks?.genres
      if (!artistGenreMap.has(artist) && Array.isArray(trackGenres) && trackGenres.length > 0) {
        artistGenreMap.set(artist, trackGenres[0])
      }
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

    const yearResults = topArtistsByYear.map(({ year, topArtist }) => ({
      year,
      top_artist: topArtist,
      top_genre: artistGenreMap.get(topArtist) ?? null,
    }))

    yearResults.sort((a, b) => a.year - b.year)

    return { available: true, years: yearResults }
  } catch {
    return empty
  }
}
