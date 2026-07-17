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

    // 0106: DB tarafında toplama — eski sayfalama döngüsü PostgREST'in
    // 1000-satır tavanına takılıp yalnız ilk 1000 olayı sayıyordu (§1.65).
    const { data, error } = await supabase.rpc('user_genre_all_counts', {
      p_user_id: userId,
    })

    if (error || !data || data.length === 0) return empty

    const totalGenreOccurrences = data.reduce(
      (sum, r) => sum + Number(r.play_count),
      0
    )
    if (totalGenreOccurrences === 0) return empty

    const genres = data
      .map((r) => ({
        genre: r.genre,
        track_count: Number(r.play_count),
        percentage:
          Math.round((Number(r.play_count) / totalGenreOccurrences) * 10000) / 100,
      }))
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

    // 0106: DB tarafında saatlik toplama (Europe/Istanbul) — §1.65 düzeltmesi.
    const { data, error } = await supabase.rpc('user_hourly_play_counts', {
      p_user_id: userId,
    })

    if (error || !data) return empty

    const hourMap = new Map<number, number>()
    let totalPlays = 0
    for (const row of data) {
      hourMap.set(row.hour, Number(row.play_count))
      totalPlays += Number(row.play_count)
    }

    if (totalPlays < 20) return empty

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

    // 0106: DB tarafında yıl-başına-şampiyon toplaması — eski sayfalama
    // 1000-satır tavanına takılıp tek yılın verisini görüyor, "en az 2 yıl"
    // şartı sağlanamadığı için bölüm hep boş kalıyordu (§1.65).
    const { data, error } = await supabase.rpc('user_era_shift', {
      p_user_id: userId,
    })

    if (error || !data) return empty
    if (data.length < 2) return empty

    return {
      available: true,
      years: data.map((r) => ({
        year: r.year,
        top_artist: r.top_artist,
        top_genre: r.top_genre ?? null,
      })),
    }
  } catch {
    return empty
  }
}
