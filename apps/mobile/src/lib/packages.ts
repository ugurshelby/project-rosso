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
import { getDateRange } from './period-range'
import type { Period } from './period'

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

// ── Şeritler (Right Now & Constants) (`user_top_strips`) ──

export interface TopStripTrack {
  strip: string
  rank: number
  track_id: string
  title: string
  artist: string
  weight: number
  image_url?: string | null
}

/**
 * Kullanıcının "Right Now" (now) ve "Constants" (evergreen) şeritlerini getirir.
 */
export function useTopStrips() {
  return useQuery({
    queryKey: ['top-strips'],
    queryFn: async (): Promise<{ now: TopStripTrack[]; evergreen: TopStripTrack[] }> => {
      const userId = await currentUserId()
      if (!userId) return { now: [], evergreen: [] }

      const { data, error } = await supabase
        .from('user_top_strips')
        .select('strip, rank, track_id, title, artist, weight, tracks(image_url)')
        .eq('user_id', userId)
        .eq('is_hidden', false)
        .order('rank', { ascending: true })

      if (error) throw error

      const mapped: TopStripTrack[] = (data ?? []).map((d: Record<string, unknown>) => {
        const trk = d.tracks as { image_url?: string } | null
        return {
          strip: String(d.strip),
          rank: Number(d.rank),
          track_id: String(d.track_id),
          title: String(d.title),
          artist: String(d.artist),
          weight: Number(d.weight),
          image_url: trk?.image_url ?? null,
        }
      })

      const now = mapped.filter((d) => d.strip === 'now')
      const evergreen = mapped.filter((d) => d.strip === 'evergreen')

      return { now, evergreen }
    },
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

// ── Dönem süzgeci: paket + RPC melezi (FAZ 11.1) ───────────────────────────

/**
 * Seçilen döneme göre "en çok" listeleri.
 *
 * 🔴 KÖK NEDEN (K3, ölçüldü 2026-08-09): `HomeScreen` dönem seçiciyi çiziyor
 *    ama `usePeriodPackage()` **parametre almıyordu** ve `queryKey` sabit
 *    `['pkg','period']` idi. Sonuç: dört sekmenin dördü de **aynı sayıyı**
 *    gösteriyordu. Efendim'in ekran görüntülerinde haftalık listede 249 çalma
 *    görünüyordu — matematiksel olarak imkânsız.
 *
 * ## Neden melez
 *
 * Web'in kendi kodu sebebi yazıyor (`src/lib/analytics/engine.ts:132`):
 * `alltime` **2211 ms** sürüyor (tarih indeksi satırları kesemiyor), bu yüzden
 * paketlendi. Hafta/ay/yıl ise zaten hızlı (6 ms · 55 ms · 43 ms) VE sık
 * değişiyor — paketlenselerdi kullanıcı dün dinlediğini bugün "bu hafta"da
 * göremezdi. Mobil aynı ayrımı uygular:
 *
 * | Dönem | Yol | Gerekçe |
 * | --- | --- | --- |
 * | `alltime` | `user_period_pkg` | hızlı yol **korunur** (11.1a) |
 * | hafta/ay/yıl | `recap_top_tracks` / `recap_top_artists` | canlı, taze (11.1b) |
 *
 * ⚠ RPC sözleşmesi canlıdan ÖLÇÜLDÜ (2026-08-09), tahmin değil:
 *   `recap_top_tracks(p_user_id uuid, p_from timestamptz, p_to timestamptz,
 *    p_limit int, p_source text)` → `(track_id, title, artist_name,
 *    play_count, total_ms, skip_count)`
 *   `recap_top_artists(… aynı imza)` → `(artist_name, play_count, total_ms)`
 *
 * ⚠ **`image_url` RPC'de YOK** (ölçüldü). Paket yolunda kapak var, RPC yolunda
 *   yok. Bu bir kayıp değil sözleşme farkı: `CoverArt` `url={null}` gelince
 *   §3.7 deterministik gradyanı çiziyor — boş gri kutu bırakmıyor. Web de
 *   aynı davranışta ("dar pencerelerde lazy yol geçerlidir").
 */
export function usePeriodTop(period: Period) {
  const paket = usePeriodPackage()

  const rpc = useQuery({
    // ⚠ 11.1c: `period` anahtarda OLMAK ZORUNDA. Yoksa React Query dört sekme
    //   için aynı cache girdisini döndürür — kırığın tam olarak kendisi.
    queryKey: ['period-top', period],
    enabled: period !== 'alltime',
    queryFn: async (): Promise<{ tracks: PeriodTopTrack[]; artists: PeriodTopArtist[] }> => {
      const userId = await currentUserId()
      if (!userId) return { tracks: [], artists: [] }

      const { from, to } = getDateRange(period)
      const args = {
        p_user_id: userId,
        p_from: from?.toISOString() ?? undefined,
        p_to: to.toISOString(),
        p_limit: 50,
      }

      // İki RPC PARALEL — biri diğerini beklemez (plan 3.10 waterfall denetimi).
      const [tracksRes, artistsRes] = await Promise.all([
        supabase.rpc('recap_top_tracks', args),
        supabase.rpc('recap_top_artists', args),
      ])

      if (tracksRes.error) throw tracksRes.error
      if (artistsRes.error) throw artistsRes.error

      type TrackRow = {
        track_id: string | null
        title: string | null
        artist_name: string | null
        play_count: number | string
        total_ms: number | string
        skip_count: number | string
      }
      type ArtistRow = {
        artist_name: string
        play_count: number | string
        total_ms: number | string
      }

      return {
        tracks: ((tracksRes.data ?? []) as TrackRow[]).map((r) => ({
          // Paket sözleşmesinde `track_id` zorunlu string; RPC null verebilir.
          // Boş string yerine ayıklamak yanlış olurdu (şarkı gerçekten var,
          // yalnız katalog eşleşmesi yok) — UI `track_id` boşsa satırı
          // tıklanamaz yapıyor, zaten doğru davranış.
          track_id: r.track_id ?? '',
          title: r.title ?? 'Bilinmeyen',
          artist_name: r.artist_name,
          play_count: Number(r.play_count),
          total_ms: Number(r.total_ms),
          skip_count: Number(r.skip_count),
          image_url: null,
        })),
        artists: ((artistsRes.data ?? []) as ArtistRow[]).map((r) => ({
          artist_name: r.artist_name,
          play_count: Number(r.play_count),
          total_ms: Number(r.total_ms),
          image_url: null,
        })),
      }
    },
    // Dar pencere sık değişir; paket katmanının 12 saatlik tazeliği burada
    // yanlış olurdu — "bu hafta" bugün dinlediğini göstermeli.
    ...cacheFor('social'),
  })

  if (period === 'alltime') {
    return {
      tracks: paket.data?.top_tracks ?? [],
      artists: paket.data?.top_artists ?? [],
      isLoading: paket.isLoading,
      isError: paket.isError,
      isRefetching: paket.isRefetching,
      refetch: () => void paket.refetch(),
    }
  }

  return {
    tracks: rpc.data?.tracks ?? [],
    artists: rpc.data?.artists ?? [],
    isLoading: rpc.isLoading,
    isError: rpc.isError,
    isRefetching: rpc.isRefetching,
    refetch: () => void rpc.refetch(),
  }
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
