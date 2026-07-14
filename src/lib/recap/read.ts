import 'server-only'

import { createClient } from '@/lib/supabase/server'

/**
 * Recap okuma katmanı (FAZ RECAP-R1).
 * build_recap RPC'sinin ürettiği payload'ı okur; sayfa/dashboard bunu kullanır.
 * Hesaplama Postgres'te (migration 0053); burada yalnız okuma + tip sözleşmesi var.
 */

export interface RecapTopTrack {
  rank: number
  track_id: string | null
  title: string | null
  artist: string | null
}

export interface RecapTopArtist {
  rank: number
  name: string | null
}

export interface RecapGenre {
  genre: string
  weight: number
}

/** Deterministik persona (build_recap üretir; rosso-recap-module §4). */
export interface RecapPersona {
  fusion_title: string // "Uykusuz Indie Ayı" / "Eklektik Yılı" / "Sessiz Ayı"
  identity_words: string[] // max 3, estetik kimlik (klinik metrik yok — İlke 1)
  frame_sentence: string // "29367 dakika — yaklaşık 20 tam gün müzik."
}

/** Yıllık recap v2 ek verileri (0091/0092) — yalnız period_type='year'de dolu. */
export interface RecapYearPeakDay {
  peak_date: string | null
  total_minutes: number | null
  track_count: number | null
  artist_count: number | null
}

export interface RecapYearDiscovery {
  new_artist_count: number
  new_track_count: number
  new_genre_count: number
  peak_discovery_month: number | null
}

export interface RecapYearPersonality {
  is_night_owl: boolean | null
  night_pct: number | null
  exploration_rate: number | null
  entropy: number | null
  mainstream_ness: number | null
  completion_loyalty: number | null
  album_focus_rate: number | null
}

export interface RecapYearSignatureCandidates {
  longest_streak_days: number
  peak_day_minutes: number | null
  peak_month_new_artists: number
  most_repeated_track_plays: number | null
  most_repeated_track_title: string | null
  most_repeated_track_artist: string | null
  peak_hour_minutes: number | null
  peak_hour: number | null
  max_genre_variety_day: number
}

export interface RecapYearMonthlyGenre {
  month: number
  dominant_genre: string
  play_minutes: number
}

export interface RecapYearExtras {
  peak_day: RecapYearPeakDay | null
  discovery: RecapYearDiscovery | null
  personality: RecapYearPersonality | null
  signature_candidates: RecapYearSignatureCandidates | null
  monthly_genres: RecapYearMonthlyGenre[]
  schema_version: number
}

/** build_recap payload v1 sözleşmesi (recaps.payload JSONB). */
export interface RecapPayload {
  total_minutes: number
  track_count: number
  /** Benzersiz sanatçı sayısı. 0067 öncesi bu alan HATALIYDI (top-5 listesinin
   *  uzunluğunu sayıyordu → her zaman ≤5). Artık gerçek DISTINCT sayı. */
  artist_count: number
  top_tracks: RecapTopTrack[]
  top_artists: RecapTopArtist[]
  genre_distribution: RecapGenre[]
  hourly: number[] // 24 eleman, Europe/Istanbul saat dilimi
  persona?: RecapPersona // R2+ (eski R1 payload'larında olmayabilir)
  /** Baskın türün toplam tür ağırlığına oranı (0–1). 0067+. */
  dominant_genre_share?: number | null
  /** hourly[] dizisinin zirve saati (0–23). Hiç dinleme yoksa null. 0067+. */
  peak_hour?: number | null
  /** Yıllık recap v2 ek verileri (0091) — build_yearly_recap_extras yazar. */
  year_extras?: RecapYearExtras
}

export interface Recap {
  id: string
  period_type: 'month' | 'year'
  period_label: string
  period_start: string
  period_end: string
  status: 'live' | 'frozen'
  payload: RecapPayload
  generated_at: string
}

export interface RecapSummary {
  id: string
  period_type: string
  period_label: string
  period_start: string
  period_end: string
  status: string
  generated_at: string
}

function toRecap(row: Record<string, unknown> | null | undefined): Recap | null {
  if (!row) return null
  return {
    id: String(row.id),
    period_type: row.period_type as 'month' | 'year',
    period_label: String(row.period_label),
    period_start: String(row.period_start),
    period_end: String(row.period_end),
    status: row.status as 'live' | 'frozen',
    payload: (row.payload ?? {}) as RecapPayload,
    generated_at: String(row.generated_at),
  }
}

/** En son aylık recap (yoksa null). */
export async function getLatestMonthlyRecap(userId: string): Promise<Recap | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_latest_monthly_recap', { p_user_id: userId })
  if (error || !data || data.length === 0) return null
  return toRecap(data[0] as Record<string, unknown>)
}

/** En son yıllık recap (yoksa null). */
export async function getLatestYearlyRecap(userId: string): Promise<Recap | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_latest_yearly_recap', { p_user_id: userId })
  if (error || !data || data.length === 0) return null
  return toRecap(data[0] as Record<string, unknown>)
}

/** Belirli dönem tipinin tüm recap arşivi (yeni → eski). */
export async function listRecaps(
  userId: string,
  periodType: 'month' | 'year'
): Promise<RecapSummary[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('list_recaps', {
    p_user_id: userId,
    p_period_type: periodType,
  })
  if (error || !data) return []
  return (data as Array<Record<string, unknown>>).map((r) => ({
    id: String(r.id),
    period_type: String(r.period_type),
    period_label: String(r.period_label),
    period_start: String(r.period_start),
    period_end: String(r.period_end),
    status: String(r.status),
    generated_at: String(r.generated_at),
  }))
}

/**
 * Belirli bir `period_label`'a ait tam recap'i (payload dahil) getirir.
 * Arşivdeki eski dönemler dahil — `get_recap_by_label` RPC'si (migration 0062,
 * SECURITY DEFINER + IDOR guard) `period_label` ile tekil recap'i çeker.
 *
 * Yıllık recap v2 (0091, 2026-07-15): period_type='year' ve payload'da
 * henüz `year_extras` yoksa (ilk ziyaret veya eski kayıt), lazy olarak
 * build_yearly_recap_extras çağrılır — build_recap'in KENDİSİNE dokunmadan,
 * aynı satırı sonradan zenginleştirir (spec §B.6 mimari kararı).
 */
export async function getRecapByLabel(userId: string, periodLabel: string): Promise<Recap | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_recap_by_label', {
    p_user_id: userId,
    p_period_label: periodLabel,
  })
  if (error || !data || data.length === 0) return null
  const recap = toRecap(data[0] as Record<string, unknown>)
  if (!recap) return null

  if (recap.period_type === 'year' && !recap.payload.year_extras) {
    try {
      const { data: extras, error: extrasErr } = await supabase.rpc('build_yearly_recap_extras', {
        p_user_id: userId,
        p_period_start: recap.period_start,
        p_period_end: recap.period_end,
        p_period_label: recap.period_label,
      })
      if (!extrasErr && extras) {
        recap.payload.year_extras = extras as unknown as RecapYearExtras
      }
    } catch {
      // Sessiz düşüş — year_extras olmadan da deck render edilebilir
      // (kartlar null/boş state gösterir, sayfa çökmez).
    }
  }

  return recap
}

/**
 * Vibe kartı için DÖNEM-BAZLI taste profili (2026-07-14 Efendim kararı):
 * "her vibe kartı recap dönemine göre seçilir, direkt taste profilimdekine
 * göre değil" — Temmuz 2025 recap'i her zaman kendi kartını gösterir, güncel
 * profil değişse bile. `matchVibeCard()` zaten `TasteProfile` şeklinde bir
 * obje bekliyor — bu fonksiyon o şekli DÖNEM İÇİ RPC'den (get_yearly_personality,
 * aylık/yıllık ortak) doldurur. Taste sayfasındaki `getTasteProfile()` (global,
 * kalıcı kimlik) ile KARIŞTIRILMAMALI — iki farklı amaç.
 */
export async function getPeriodTasteProfile(
  userId: string,
  periodStart: string,
  periodEnd: string,
): Promise<import('@/lib/analytics/taste-profile').TasteProfile> {
  const empty: import('@/lib/analytics/taste-profile').TasteProfile = {
    available: false,
    explorationRate: null, shuffleReliance: null, completionLoyalty: null,
    intentionality: null, peakHour: null, isNightOwl: null, countryDiversity: null,
    entropy: null, dominantGenre: null, mainstreamNess: null, mainstreamSource: null,
    identityWords: [], identityBlurb: null,
    hasL2: false, hasL3: false, genreCoveragePct: 0, isMature: false,
  }
  try {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('get_yearly_personality', {
      p_user_id: userId,
      p_period_start: periodStart,
      p_period_end: periodEnd,
    })
    if (error || !data || data.length === 0) return empty
    const row = data[0]!
    return {
      ...empty,
      available: true,
      explorationRate: row.exploration_rate,
      completionLoyalty: row.completion_loyalty,
      isNightOwl: row.is_night_owl,
      entropy: row.entropy,
      mainstreamNess: row.mainstream_ness,
    }
  } catch {
    return empty
  }
}
