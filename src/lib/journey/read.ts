import 'server-only'
import { createClient } from '@/lib/supabase/server'
import { systemLog } from '@/lib/observability/logger'

/**
 * Musical Journey okuma katmanı — YIL BAZLI (2026-07-12).
 *
 * FAZ D (2026-07-19, big-changes.md): anlatı motoru, MILESTONES anketi ve kilit
 * sistemi kaldırıldı. Bu katman artık YALNIZCA dinleme verisi okur — anket
 * cevabından türetilen hiçbir metin/rozet üretilmez. Journey, recap verisi
 * hazır olduğu anda kilitsiz açılır.
 */

export interface JourneyEra {
  label: string
  startYear: number
  endYear: number
  title: string
  obsession: { title: string; artist: string; plays: number } | null
}

export interface JourneyArc {
  firstTrack: {
    title: string
    artist: string
    playedAt: string
    trackId: string | null
    imageUrl: string | null
  }
  /** trackId varsa canlı sorgudan (0088) — kapak gösterilebilir.
   *  imageUrl doluysa (0125) kapak lazy istek atmadan basılır. */
  lastTrack: {
    title: string
    artist: string
    playedAt: string
    trackId: string | null
    imageUrl: string | null
  }
  eras: JourneyEra[]
  biggestShift: { from: string; to: string; year: string } | null
  /**
   * A6 — araba dinlemesi (migration 0183, payload schema_version 2).
   *
   * ⚠ Ayrı ekran YOK: journey'de tek satır. Seansı olmayan kullanıcıda `null`
   * gelir ve satır hiç basılmaz. Eski (v1) payload'larda alan yoktur —
   * o da null'a düşer, cron bir sonraki turda doldurur.
   */
  car: { sessions: number; hours: number } | null
}

/** Tür kırılımı — hero'nun altındaki barlar. */
export interface GenreSlice {
  label: string
  share: number // 0..1
}

/**
 * Bir yılın sinyalleri (migration 0071).
 *
 * Tür artık HERO (sade "Hip-Hop"), dağınıklık ALTINDA kırılım olarak açılır —
 * "Eklektik" sıfatı kaldırıldı (her yıl tekrarlanıp ayırt ediciliğini kaybetmişti).
 */
export interface JourneyYear {
  year: number
  playCount: number
  /** Gerçek dinleme süresi (dakika) — 0103, play_count'un dakikayla karıştırılmasını önler. */
  totalMinutes: number
  trackCount: number
  artistCount: number
  newArtistCount: number
  /** 0..1 — o yıl ilk kez dinlenen sanatçı oranı. Efendim: %95 → %23 (çöküş). */
  discoveryRate: number
  /** Şarkı başına ortalama tekrar. */
  loyalty: number
  /** Baskın tür — HERO. */
  genreLabel: string
  /** Kaç farklı tür dinlendi (dağınıklığın SOMUT hâli — 2023'te 50). */
  genreVariety: number
  /** Baskın türün payı 0..1. */
  dominantShare: number
  /** İlk 6 tür + payları. */
  genreBreakdown: GenreSlice[]
  /** Tür DEĞİŞTİ ve (keşif ≥15 puan düştü VEYA hacim ≥%25 değişti). */
  isBreakpoint: boolean
  topTrack: { title: string; artist: string; plays: number } | null
}

/** Bento mozaiğindeki bir kapak. */
export interface JourneyCover {
  trackId: string
  title: string
  artist: string
  spotifyId: string | null
  /**
   * Kalıcı Storage kopyamızın URL'si (migration 0125). Doluysa Journey
   * kapağı ilk render'da basılır — lazy istek yok (Efendim, 2026-07-21:
   * "journey'de de tak diye gelmeli"). Boşsa bileşen eski lazy yoluna düşer.
   */
  imageUrl: string | null
  plays: number
}

interface RawYear {
  year: number
  play_count: number
  total_minutes: number
  track_count: number
  artist_count: number
  new_artist_count: number
  discovery_rate: number
  loyalty: number
  genre_label: string | null
  genre_variety: number
  dominant_share: number
  genre_breakdown: GenreSlice[] | null
  is_breakpoint: boolean
  top_track_title: string | null
  top_track_artist: string | null
  top_track_plays: number | null
}

/**
 * Paketten okunan yıl kartları + kapak mozaiği — TEK sorgu (Aşama 3, paket #1).
 *
 * `null` dönerse **paket henüz üretilmemiş** demektir; çağıran taraf
 * *"hazırlanıyor"* göstermeli — **asla canlı hesaba düşmemeli** (§12.4-A
 * bağlayıcı kuralı). Canlı hesap 3303 ms + yıl başına bir kapak sorgusu eder;
 * bunu "yedek yol" diye bırakmak, düzelttiğimiz yavaşlığı en kötü anda
 * (ilk ziyaret) geri getirirdi — Bulgu 4.5-A'nın hikâyesi.
 */
export interface JourneyYearsPackage {
  years: JourneyYear[]
  covers: Record<number, JourneyCover[]>
  /** Paketin üretildiği an — tazelik göstergesi için. */
  generatedAt: string
}

interface PkgPayload extends RawYear {
  covers?: {
    track_id: string
    title: string
    artist: string | null
    spotify_id: string | null
    image_url: string | null
    plays: number
  }[]
}

/** Ham paket satırını arayüz tiplerine çevirir (RPC yolundaki map ile aynı). */
function mapPkgYear(p: PkgPayload): JourneyYear {
  return {
    year: p.year,
    playCount: Number(p.play_count),
    totalMinutes: Number(p.total_minutes),
    trackCount: Number(p.track_count),
    artistCount: Number(p.artist_count),
    newArtistCount: Number(p.new_artist_count),
    discoveryRate: Number(p.discovery_rate),
    loyalty: Number(p.loyalty),
    genreLabel: p.genre_label ?? '',
    genreVariety: Number(p.genre_variety),
    dominantShare: Number(p.dominant_share),
    genreBreakdown: p.genre_breakdown ?? [],
    isBreakpoint: p.is_breakpoint,
    topTrack: p.top_track_title
      ? {
          title: p.top_track_title,
          artist: p.top_track_artist ?? 'Bilinmeyen sanatçı',
          plays: Number(p.top_track_plays ?? 0),
        }
      : null,
  }
}

/**
 * @param coversPerYear Kaç kapak döndürülsün. Paket 20 kapakla üretilir
 * (§"paket ne tutmalı": top-N'de fazlasını sakla, azını göster) — sayfa 12
 * istiyor. Fazla saklamak, gösterim sayısı değişince paketi yeniden üretme
 * ihtiyacını kaldırır.
 */
export async function getJourneyYearsPackage(
  userId: string,
  coversPerYear = 12,
): Promise<JourneyYearsPackage | null> {
  try {
    const supabase = await createClient()
    // NOT: tablo migration 0159 ile eklendi; üretilmiş tip dosyası henüz
    // tanımıyor (`db:types` scripti güvenilmez — bkz. lib/phase/read.ts notu).
    const { data, error } = await (
      supabase.from as unknown as (t: string) => {
        select: (c: string) => {
          eq: (c: string, v: unknown) => {
            order: (c: string, o: { ascending: boolean }) => Promise<{
              data: { year: number; payload: PkgPayload; generated_at: string }[] | null
              error: unknown
            }>
          }
        }
      }
    )('journey_year_pkg')
      .select('year, payload, generated_at')
      .eq('user_id', userId)
      .order('year', { ascending: true })

    if (error) throw error
    if (!data || data.length === 0) return null // paket YOK → "hazırlanıyor"

    const years: JourneyYear[] = []
    const covers: Record<number, JourneyCover[]> = {}

    for (const row of data) {
      years.push(mapPkgYear(row.payload))
      covers[row.year] = (row.payload.covers ?? [])
        .slice(0, coversPerYear)
        .map((c) => ({
          trackId: c.track_id,
          title: c.title,
          artist: c.artist ?? 'Bilinmeyen sanatçı',
          spotifyId: c.spotify_id,
          imageUrl: c.image_url,
          plays: Number(c.plays),
        }))
    }

    return {
      years,
      covers,
      generatedAt: data[0]?.generated_at ?? new Date().toISOString(),
    }
  } catch (err) {
    void systemLog({
      operation: 'journey_year_pkg_read',
      userId,
      severity: 'warn',
      errorCode: 'pkg_read_failed',
      errorMessage: err instanceof Error ? err.message : String(err),
    })
    // Okuma HATASI da "paket yok" sayılır — canlı hesaba düşmeyiz.
    return null
  }
}

/**
 * Yıl bazlı sinyaller (0071). Veri yetersiz yıllar HİÇ dönmez — Efendim'in
 * 2017/2018/2019'u (14 / 0 / 73 dinleme) burada yok.
 *
 * ⚠ 2026-07-31 (Aşama 3): Sayfa artık bunu ÇAĞIRMIYOR —
 * `getJourneyYearsPackage` kullanıyor. Bu fonksiyon **paket üreticisinin**
 * (SQL tarafı, `build_journey_year_pkg`) dayandığı RPC'yi sarmalıyor ve
 * `/api/analytics/*` gibi başka çağıranlar için duruyor.
 * Silmeden önce `grep` ile tüm çağıranlar aranmalı (§12.3).
 */
export async function getJourneyYears(userId: string): Promise<JourneyYear[]> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('get_journey_years', {
      p_user_id: userId,
    })
    if (error) throw error
    return ((data ?? []) as RawYear[]).map((r) => ({
      year: r.year,
      playCount: Number(r.play_count),
      totalMinutes: Number(r.total_minutes),
      trackCount: Number(r.track_count),
      artistCount: Number(r.artist_count),
      newArtistCount: Number(r.new_artist_count),
      discoveryRate: Number(r.discovery_rate),
      loyalty: Number(r.loyalty),
      genreLabel: r.genre_label ?? '',
      genreVariety: Number(r.genre_variety),
      dominantShare: Number(r.dominant_share),
      genreBreakdown: r.genre_breakdown ?? [],
      isBreakpoint: r.is_breakpoint,
      topTrack: r.top_track_title
        ? {
            title: r.top_track_title,
            artist: r.top_track_artist ?? 'Bilinmeyen sanatçı',
            plays: Number(r.top_track_plays ?? 0),
          }
        : null,
    }))
  } catch (err) {
    void systemLog({
      operation: 'journey_years',
      userId,
      severity: 'warn',
      errorCode: 'years_failed',
      errorMessage: err instanceof Error ? err.message : String(err),
    })
    return []
  }
}

/** Bir yılın kapak mozaiği (gerçek kapaklar — 11.659/11.682 şarkı çekilebilir). */
export async function getJourneyYearCovers(
  userId: string,
  year: number,
  limit = 20,
): Promise<JourneyCover[]> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('get_journey_year_covers', {
      p_user_id: userId,
      p_year: year,
      p_limit: limit,
    })
    if (error) throw error
    return ((data ?? []) as {
      track_id: string
      title: string
      artist: string | null
      spotify_id: string | null
      image_url: string | null
      plays: number
    }[]).map((r) => ({
      trackId: r.track_id,
      title: r.title,
      artist: r.artist ?? 'Bilinmeyen sanatçı',
      spotifyId: r.spotify_id,
      // Kalıcı Storage kopyamız (migration 0125). Doluysa arayüz kapağı
      // ilk render'da basar — lazy istek atmaz.
      imageUrl: r.image_url,
      plays: Number(r.plays),
    }))
  } catch (err) {
    void systemLog({
      operation: 'journey_covers',
      userId,
      severity: 'warn',
      errorCode: 'covers_failed',
      errorMessage: err instanceof Error ? err.message : String(err),
    })
    return []
  }
}

interface JourneyPlayedLiveRow {
  track_id: string
  title: string
  artist: string | null
  image_url: string | null
  played_at: string
}

/** Kronolojik akış + zevk evrimi + dönem obsesyonları (§10.1). */
export async function getJourneyArc(userId: string): Promise<JourneyArc | null> {
  try {
    const supabase = await createClient()

    // 2026-07-30 (Aşama 1, Bulgu 4.6-A): arc payload'ı ile "Bugün" kartı
    // PARALEL çekilir. Eskiden seri bekliyordu (payload oku → sonra son çalan),
    // oysa ikisi birbirinden bağımsız: biri kayıtlı payload'ı, diğeri canlı son
    // şarkıyı getiriyor. Bir ağ turu kazancı (~45 ms).
    //
    // "Bugün" kartının canlı kalması BİLİNÇLİ (2026-07-14, Efendim: 11 Temmuz'dan
    // kalma şarkı görünüyordu — cache yalnız satır yokken üretiliyordu). Yani bu
    // sorgu A·Canlı sınıfında; paketlenmeyecek, sadece paralelleştirildi.
    const [existingResp, liveLastResp, liveFirstResp] = await Promise.all([
      supabase
        .from('journey_arc')
        .select('payload')
        .eq('user_id', userId)
        .maybeSingle(),
      Promise.resolve(
        supabase.rpc('get_journey_last_played', { p_user_id: userId }),
      )
        .then((r) => (r.error ? null : r.data))
        .catch(() => null),
      Promise.resolve(
        supabase.rpc('get_journey_first_played' as 'get_journey_last_played', {
          p_user_id: userId,
        }),
      )
        .then((r) => (r.error ? null : (r.data as JourneyPlayedLiveRow[] | null)))
        .catch(() => null),
    ])

    let payload = existingResp.data?.payload as Record<string, unknown> | undefined

    if (!payload) {
      const { data: built, error } = await supabase.rpc('build_journey_arc', {
        p_user_id: userId,
      })
      if (error) throw error
      payload = (built as Record<string, unknown>) ?? undefined
    }

    if (!payload) return null // hiç dinleme yok — uydurma arc üretmeyiz
    const arc = mapArc(payload)
    if (!arc) return null

    const lastRow = liveLastResp?.[0]
    if (lastRow) {
      arc.lastTrack = {
        title: lastRow.title,
        artist: lastRow.artist ?? 'Bilinmeyen sanatçı',
        playedAt: lastRow.played_at,
        trackId: lastRow.track_id,
        imageUrl: (lastRow as { image_url?: string | null }).image_url ?? null,
      }
    }

    const firstRow = liveFirstResp?.[0]
    if (firstRow) {
      arc.firstTrack = {
        title: firstRow.title,
        artist: firstRow.artist ?? 'Bilinmeyen sanatçı',
        playedAt: firstRow.played_at,
        trackId: firstRow.track_id,
        imageUrl: firstRow.image_url ?? null,
      }
    }

    return arc
  } catch (err) {
    void systemLog({
      operation: 'journey_arc',
      userId,
      severity: 'warn',
      errorCode: 'arc_failed',
      errorMessage: err instanceof Error ? err.message : String(err),
    })
    return null
  }
}

interface RawTrack { title?: string; artist?: string; played_at?: string; plays?: number }
interface RawEra {
  label?: string
  start_year?: number
  end_year?: number
  title?: string
  obsession?: RawTrack | null
}

function mapArc(p: Record<string, unknown>): JourneyArc | null {
  const first = p.first_track as RawTrack | undefined
  const last = p.last_track as RawTrack | undefined
  if (!first?.title || !last?.title) return null

  const rawEras = (p.eras as RawEra[] | undefined) ?? []
  const shift = p.biggest_shift as { from?: string; to?: string; year?: string } | null

  // A6 (0183): araba özeti. Üç durumda da null olmalı — alan hiç yok (v1
  // payload), JSON null (seans yok), ya da sessions 0. Sıfır saatlik bir
  // "yolculuk" cümlesi kurmayız.
  const rawCar = p.car as { sessions?: number; hours?: number } | null | undefined
  const car =
    rawCar && (rawCar.sessions ?? 0) > 0
      ? { sessions: rawCar.sessions ?? 0, hours: Number(rawCar.hours ?? 0) }
      : null

  return {
    firstTrack: {
      title: first.title,
      artist: first.artist ?? 'Bilinmeyen sanatçı',
      playedAt: first.played_at ?? '',
      trackId: null,
      imageUrl: null,
    },
    lastTrack: {
      title: last.title ?? '',
      artist: last.artist ?? 'Bilinmeyen sanatçı',
      playedAt: last.played_at ?? '',
      // Cache payload'ında kapak yok; hemen ardından gelen canlı sorgu
      // (get_journey_last_played) ikisini de tazeler.
      trackId: null,
      imageUrl: null,
    },
    eras: rawEras.map((e) => ({
      label: e.label ?? '',
      startYear: e.start_year ?? 0,
      endYear: e.end_year ?? 0,
      title: e.title ?? '',
      obsession: e.obsession?.title
        ? {
            title: e.obsession.title,
            artist: e.obsession.artist ?? 'Bilinmeyen sanatçı',
            plays: e.obsession.plays ?? 0,
          }
        : null,
    })),
    biggestShift:
      shift?.from && shift.to
        ? { from: shift.from, to: shift.to, year: shift.year ?? '' }
        : null,
    car,
  }
}
