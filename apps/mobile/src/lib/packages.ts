import { useQuery } from '@tanstack/react-query'
import { supabase } from './supabase'

/**
 * Paket-tabanlı veri hook'ları — "UI HESAPLAMAZ, hazır paket okur".
 *
 * Mimari (bkz. hafıza: komponent paketleri mimarisi, Aşama 3 / 2026-08-01):
 * ağır hesaplar cron tarafından önceden yapılır ve `*_pkg` tablolarına yazılır.
 * Okuma tek `select` — telefonda saniyeler değil milisaniyeler.
 *
 * ⚠ §12.4-A KIRMIZI ÇİZGİ: paket yoksa BOŞ döner, canlı hesaba DÜŞMEZ.
 * Ekran "hazırlanıyor" der (`PreparingState`). Yedek yol diye ağır RPC'yi
 * tutmak, düzeltilen yavaşlığı en kötü anda geri getirir.
 *
 * ⚠ Paket sözleşmeleri canlı DB'den ÖLÇÜLDÜ (2026-08-04). Alan adları tahmin
 * değil; değişirse burası da değişmeli.
 *
 * Güvenlik: tüm tablolar RLS korumalı (ölçüldü — 7/7 paket tablosunda
 * `rls_on=true`). Mobil anon key ile çağırır, `auth.uid()` kendi satırını verir.
 */

/** Oturumdaki kullanıcının id'si; yoksa null. */
async function currentUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getUser()
  return data.user?.id ?? null
}

/**
 * Paket okuma ortak gövdesi: kullanıcı yoksa null, satır yoksa null.
 * `maybeSingle()` — kullanıcı başına ≤1 satır (paket tabloları böyle kurgulandı).
 */
async function readPackage<T>(table: string): Promise<T | null> {
  const userId = await currentUserId()
  if (!userId) return null

  const { data, error } = await supabase
    .from(table)
    .select('payload, generated_at')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) throw error
  if (!data) return null
  return (data as { payload: T }).payload ?? null
}

// ── Toplam istatistikler (`user_stats_pkg`) ──

export interface GenreCount {
  genre: string
  play_count: number
}

export interface StatsPackage {
  /** Tüm zamanlar toplam dinleme (ms). */
  total_ms: number
  /** Son 1 yıl toplam dinleme (ms). */
  total_ms_1y: number
  unique_tracks: number
  unique_artists: number
  genres: GenreCount[]
}

/**
 * Ana Sayfa ve Profil'in temel sayıları.
 * Ölçülen sözleşme: `{total_ms, total_ms_1y, unique_tracks, unique_artists, genres[]}`
 */
export function useStatsPackage() {
  return useQuery({
    queryKey: ['pkg', 'stats'],
    queryFn: () => readPackage<StatsPackage>('user_stats_pkg'),
    staleTime: 10 * 60 * 1000,
  })
}

// ── Zevk paketi (`user_taste_pkg`) ──

export interface HourlyCount {
  hour: number
  play_count: number
}

export interface TastePackage {
  genres: GenreCount[]
  hourly: HourlyCount[]
}

/**
 * Zevkin ekranı: tür DNA'sı + saatlik dağılım (kronotip).
 * Ölçülen sözleşme: `{genres[{genre,play_count}], hourly[{hour,play_count}]}`
 */
export function useTastePackage() {
  return useQuery({
    queryKey: ['pkg', 'taste'],
    queryFn: () => readPackage<TastePackage>('user_taste_pkg'),
    staleTime: 10 * 60 * 1000,
  })
}

// ── Dönem paketi (`user_period_pkg`) ──

export interface PeriodTopTrack {
  title: string
  track_id: string
  artist_name: string | null
  play_count: number
  total_ms: number
  skip_count?: number
}

export interface PeriodTopArtist {
  artist_name: string
  play_count: number
  total_ms: number
}

export interface PeriodPackage {
  summary: {
    total_ms: number
    total_tracks: number
    total_artists: number
  }
  top_tracks: PeriodTopTrack[]
  top_artists: PeriodTopArtist[]
}

/**
 * Ana Sayfa'nın "en çok" listeleri.
 * Ölçülen sözleşme: `{summary{total_ms,total_tracks,total_artists}, top_tracks[], top_artists[]}`
 *
 * ⚠ Paket görsel taşımıyor (ölçüldü: top_tracks'te `image_url` YOK) — kapaklar
 * `CoverArt` fallback'ine düşer (§3.7 deterministik gradyan). Bu bir eksiklik
 * değil, tasarlanmış davranış: kapak için ayrıca sorgu atmak, listeyi
 * yavaşlatırdı.
 */
export function usePeriodPackage() {
  return useQuery({
    queryKey: ['pkg', 'period'],
    queryFn: () => readPackage<PeriodPackage>('user_period_pkg'),
    staleTime: 10 * 60 * 1000,
  })
}

// ── Örüntü paketi (`user_pattern_pkg`) ──

export interface PatternHour {
  hour: number
  total_ms: number
  play_count: number
}

export interface PatternPlatform {
  source: string
  percentage: number
  play_count: number
}

export interface PatternPackage {
  hourly: PatternHour[]
  platforms: PatternPlatform[]
}

/**
 * Dinleme örüntüsü: saat ısı haritası + platform dağılımı.
 * Ölçülen sözleşme: `{hourly[{hour,total_ms,play_count}], platforms[{source,percentage,play_count}]}`
 */
export function usePatternPackage() {
  return useQuery({
    queryKey: ['pkg', 'pattern'],
    queryFn: () => readPackage<PatternPackage>('user_pattern_pkg'),
    staleTime: 10 * 60 * 1000,
  })
}

// ── Kronotip türetimi (paketten, UI'da hesap DEĞİL) ──

export type Chronotype = 'night' | 'morning' | 'noon' | 'evening'

export const CHRONOTYPE_LABEL: Record<Chronotype, string> = {
  night: 'Gece Dinleyicisi',
  morning: 'Sabah Dinleyicisi',
  noon: 'Öğle Dinleyicisi',
  evening: 'Akşam Dinleyicisi',
}

export const CHRONOTYPE_DESCRIPTION: Record<Chronotype, string> = {
  night: 'Gece saatlerinde dinlersin; sessizlikte ritim bulursun.',
  morning: 'Güne müzikle başlarsın.',
  noon: 'Günün ortasında müzik sana iyi gelir.',
  evening: 'Günü kapatırken müzik yanındadır.',
}

/**
 * Saatlik dağılımdan baskın zaman dilimini bulur.
 *
 * Bu bir AĞIR hesap değil — 24 elemanlı bir dizide toplama. Paket zaten
 * saatlik kırılımı hazır veriyor; buradaki tek iş etiketleme. Web'in
 * `taste/page.tsx` içindeki dilim sınırlarıyla aynı:
 * gece 0-5 · sabah 6-11 · öğle 12-17 · akşam 18-23
 */
export function deriveChronotype(hourly: HourlyCount[] | undefined | null): Chronotype | null {
  if (!hourly || hourly.length === 0) return null

  const buckets: Record<Chronotype, number> = { night: 0, morning: 0, noon: 0, evening: 0 }
  for (const h of hourly) {
    const hour = Number(h.hour)
    const count = Number(h.play_count) || 0
    if (!Number.isFinite(hour)) continue
    if (hour < 6) buckets.night += count
    else if (hour < 12) buckets.morning += count
    else if (hour < 18) buckets.noon += count
    else buckets.evening += count
  }

  const total = Object.values(buckets).reduce((a, b) => a + b, 0)
  if (total === 0) return null

  return (Object.keys(buckets) as Chronotype[]).reduce((best, key) =>
    buckets[key] > buckets[best] ? key : best,
  )
}
