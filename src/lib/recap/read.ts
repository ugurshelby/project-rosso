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
 */
export async function getRecapByLabel(userId: string, periodLabel: string): Promise<Recap | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_recap_by_label', {
    p_user_id: userId,
    p_period_label: periodLabel,
  })
  if (error || !data || data.length === 0) return null
  return toRecap(data[0] as Record<string, unknown>)
}
