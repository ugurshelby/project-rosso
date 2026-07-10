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

/**
 * Yılın şampiyon sanatçısı — her yıl için o yılın EN ÇOK DİNLENEN sanatçısı.
 * "Sadık Sanatçılar" bölümünü besler: en eski yıldan bugüne, yıl başına 1 satır.
 * (Eski "distinct_years × log" sadakat mantığı yanlıştı; bkz. migration 0057.)
 */
export interface LoyalArtist {
  year: number
  artist_name: string
  play_count: number
  total_ms: number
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

/**
 * Her yılın şampiyon sanatçısı — en eski yıldan bugüne, yıl başına o yılın
 * en çok dinlenen (ms_played) sanatçısı. get_yearly_champion_artists RPC (0057).
 * limit parametresi geriye-uyum için tutulur; her yıl bir satır döner (kırpma yok).
 */
export async function getLoyalArtists(
  userId: string,
  limit?: number
): Promise<LoyalArtist[]> {
  void limit
  try {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('get_yearly_champion_artists', {
      p_user_id: userId,
    })
    if (error || !data) return []
    return (data as Array<{
      year: number
      artist_name: string
      play_count: number
      total_ms: number
    }>).map((r) => ({
      year: r.year,
      artist_name: r.artist_name,
      play_count: r.play_count,
      total_ms: r.total_ms,
    }))
  } catch (err) {
    // S4: hata yutulmasın — Vercel loglarında görünür olsun
    console.error('[analytics] identity yıllık sanatçı sorgusu başarısız — boş veri döndü:', err)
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
