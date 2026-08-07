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
    staleTime: cacheFor('daily').staleTime,
    gcTime: cacheFor('daily').gcTime,
  })
}

// ── Zevk paketi (`user_taste_pkg`) ──

// Saatlik sayaç tipi kronotip modülünde tanımlı — tek kaynak (iki yerde
// ayrı tanımlamak, biri değişince sessizce ayrışmaya davetiye çıkarır).
export type { HourlyCount } from './chronotype'
import type { HourlyCount } from './chronotype'
import { cacheFor } from './cache-policy'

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
    staleTime: cacheFor('daily').staleTime,
    gcTime: cacheFor('daily').gcTime,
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
  /**
   * Kapak — paketin alanı (migration 0214, plan 08).
   *
   * Doluysa `CoverArt url=` ile anında basılır. `null` ise §3.7 deterministik
   * gradyan devreye girer (boş gri kutu bırakılmaz).
   *
   * ⚠ Eski paketlerde bu alan YOK — cron bir sonraki turda üzerine yazar.
   */
  image_url?: string | null
}

export interface PeriodTopArtist {
  artist_name: string
  play_count: number
  total_ms: number
  /** Sanatçı görseli — paketten (bkz. PeriodTopTrack.image_url). */
  image_url?: string | null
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
 * Kapaklar da PAKETİN İÇİNDE gelir (migration 0214, plan 08 — 2026-08-05):
 * `top_tracks[].image_url` ve `top_artists[].image_url`. Ayrıca sorgu atılmaz,
 * kapak listeyle birlikte tek okumada gelir.
 *
 * ⚠ Görseli olmayan içerikte alan `null` olur → `CoverArt` §3.7 deterministik
 * gradyanı çizer (boş gri kutu bırakılmaz).
 */
export function usePeriodPackage() {
  return useQuery({
    queryKey: ['pkg', 'period'],
    queryFn: () => readPackage<PeriodPackage>('user_period_pkg'),
    staleTime: cacheFor('daily').staleTime,
    gcTime: cacheFor('daily').gcTime,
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
    staleTime: cacheFor('daily').staleTime,
    gcTime: cacheFor('daily').gcTime,
  })
}

// ── Kronotip türetimi ──
//
// Mantık `./chronotype.ts` içinde: orası React Native'e bağımlı DEĞİL, bu
// yüzden Node test ortamında koşabiliyor (bu dosya `supabase.ts` üzerinden
// RN'i çekiyor ve RN'in Flow sözdizimi test derleyicisinde parse edilemiyor).
// Ekranlar buradan da içe aktarabilsin diye yeniden dışa aktarıyoruz.
export {
  deriveChronotype,
  CHRONOTYPE_LABEL,
  CHRONOTYPE_DESCRIPTION,
  type Chronotype,
} from './chronotype'
