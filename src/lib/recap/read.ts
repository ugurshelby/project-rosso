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
  artist_count: number
  top_tracks: RecapTopTrack[]
  top_artists: RecapTopArtist[]
  genre_distribution: RecapGenre[]
  hourly: number[] // 24 eleman, Europe/Istanbul saat dilimi
  persona?: RecapPersona // R2+ (eski R1 payload'larında olmayabilir)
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
 *
 * GEÇİCİ UYARLAMA (Story-Deck UI-first fazı, 2026-07-11): DB'de `period_label`
 * ile tekil recap çeken bir RPC henüz yok — yalnız `get_latest_*` (en son) ve
 * `list_recaps` (özet, payload'sız) var. Bu fonksiyon önce en son aylık/yıllık
 * recap'i dener, `period_label` eşleşirse onu döner. Eşleşmezse `null` — arşivdeki
 * eski dönemler için gerçek bir `get_recap_by_label` RPC'si gerekir (Efendim backend'i
 * bağlarken eklenecek).
 */
export async function getRecapByLabel(userId: string, periodLabel: string): Promise<Recap | null> {
  const [monthly, yearly] = await Promise.all([
    getLatestMonthlyRecap(userId),
    getLatestYearlyRecap(userId),
  ])
  if (monthly && monthly.period_label === periodLabel) return monthly
  if (yearly && yearly.period_label === periodLabel) return yearly
  return null
}
