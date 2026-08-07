/**
 * Katalog ve dinleme sorguları — FAZ 3.1/3.2.
 *
 * 🔴 NEDEN AYRI DOSYA: `queries.ts` 613 satır; buraya eklemek onu 800'e
 *    çıkarırdı. Katalog (şarkı/sanatçı/albüm detayı) kendi alanı.
 *
 * Web karşılıkları:
 *   `getRecentActivity`  → `src/lib/analytics/engine.ts`
 *   track/artist detayı  → `src/app/(dashboard)/track|artist/...`
 *
 * ⚠ Cache katmanı `cacheFor()`'dan gelir — elle `staleTime` YASAK (M4).
 */

import { useQuery } from '@tanstack/react-query'
import { supabase } from './supabase'
import { cacheFor } from './cache-policy'

// ── Son dinlenenler ────────────────────────────────────────────────────────

export interface RecentPlay {
  playedAt: string
  trackId: string | null
  title: string
  artist: string | null
  imageUrl: string | null
}

/**
 * Dashboard'daki "Son Dinlenenler" bölümü — web ile aynı 5 satır.
 *
 * ⚠ `image_url` JOIN'den gelir: `tracks` zaten okunuyor, tek kolon eklemek
 *   ek sorgu DEĞİL — ama kapak başına ayrı istek atmayı tamamen kaldırır.
 *
 * ⚠ RLS: `play_events` yalnız `auth.uid()` satırlarını döndürür; kullanıcı
 *   kimliği ayrıca `.eq()` ile verilmez (gereksiz, RLS zaten süzüyor).
 */
export function useRecentPlays(limit = 5) {
  return useQuery({
    queryKey: ['recent-plays', limit],
    queryFn: async (): Promise<RecentPlay[]> => {
      const { data, error } = await supabase
        .from('play_events')
        .select('played_at, track_id, tracks(title, artists, image_url)')
        .not('track_id', 'is', null)
        .order('played_at', { ascending: false })
        .limit(limit)

      if (error || !data) return []

      type Row = {
        played_at: string
        track_id: string | null
        tracks: { title: string | null; artists: string[] | null; image_url: string | null } | null
      }

      return (data as unknown as Row[]).map((r) => ({
        playedAt: r.played_at,
        trackId: r.track_id,
        title: r.tracks?.title ?? 'Bilinmeyen',
        artist: r.tracks?.artists?.[0] ?? null,
        imageUrl: r.tracks?.image_url ?? null,
      }))
    },
    // Son dinlenenler sık değişir ama "dün ne dinledim" de değerli —
    // günlük katman yerine sosyal katmanın tazeliği daha uygun.
    ...cacheFor('social'),
  })
}

// ── Şarkı detayı ───────────────────────────────────────────────────────────

export interface TrackDetail {
  id: string
  title: string
  artists: string[]
  album: string | null
  imageUrl: string | null
  genres: string[]
  releaseYear: number | null
  playCount: number
  firstPlayedAt: string | null
  lastPlayedAt: string | null
}

/**
 * Şarkı detayı — web `/track/[id]` karşılığı.
 *
 * İki okuma: katalog satırı (`tracks`) + kullanıcının o şarkıyla ilişkisi
 * (`play_events` toplamı). İkincisi RLS ile kendi verisine sınırlı.
 */
export function useTrackDetail(trackId: string | null) {
  return useQuery({
    queryKey: ['track-detail', trackId],
    enabled: Boolean(trackId),
    queryFn: async (): Promise<TrackDetail | null> => {
      if (!trackId) return null

      const { data: track, error } = await supabase
        .from('tracks')
        .select('id, title, artists, album, image_url, genres, release_year')
        .eq('id', trackId)
        .maybeSingle()

      if (error || !track) return null

      // Kullanıcının bu şarkıyla ilişkisi — kaç kez, ne zaman.
      const { data: plays } = await supabase
        .from('play_events')
        .select('played_at')
        .eq('track_id', trackId)
        .order('played_at', { ascending: true })

      const satirlar = (plays ?? []) as Array<{ played_at: string }>

      return {
        id: track.id,
        title: track.title ?? 'Bilinmeyen',
        artists: track.artists ?? [],
        album: track.album ?? null,
        imageUrl: track.image_url ?? null,
        genres: track.genres ?? [],
        releaseYear: track.release_year ?? null,
        playCount: satirlar.length,
        firstPlayedAt: satirlar[0]?.played_at ?? null,
        lastPlayedAt: satirlar[satirlar.length - 1]?.played_at ?? null,
      }
    },
    // Katalog satırı donmuş; kullanıcı istatistiği günlük değişir → daily.
    ...cacheFor('daily'),
  })
}

// ── Sanatçı detayı ─────────────────────────────────────────────────────────

export interface ArtistDetail {
  name: string
  imageUrl: string | null
  genres: string[]
  trackCount: number
  playCount: number
  topTracks: Array<{ trackId: string; title: string; playCount: number; imageUrl: string | null }>
}

/**
 * Sanatçı detayı — web `/artist/[name]` karşılığı.
 *
 * ⚠ Sanatçı bir TABLO satırı değil, `tracks.artists[]` içindeki bir ad.
 *   Bu yüzden eşleşme dizi üzerinden (`contains`) yapılır.
 */
export function useArtistDetail(artistName: string | null) {
  return useQuery({
    queryKey: ['artist-detail', artistName],
    enabled: Boolean(artistName),
    queryFn: async (): Promise<ArtistDetail | null> => {
      if (!artistName) return null

      const { data: artist } = await supabase
        .from('artists')
        .select('name, image_url, genres')
        .eq('name', artistName)
        .maybeSingle()

      const { data: tracks } = await supabase
        .from('tracks')
        .select('id, title, image_url')
        .contains('artists', [artistName])
        .limit(50)

      const trackRows = (tracks ?? []) as Array<{
        id: string
        title: string | null
        image_url: string | null
      }>

      return {
        name: artistName,
        imageUrl: artist?.image_url ?? null,
        genres: artist?.genres ?? [],
        trackCount: trackRows.length,
        playCount: 0, // FAZ 7'de `user_period_pkg`'den beslenecek
        topTracks: trackRows.slice(0, 10).map((t) => ({
          trackId: t.id,
          title: t.title ?? 'Bilinmeyen',
          playCount: 0,
          imageUrl: t.image_url,
        })),
      }
    },
    ...cacheFor('daily'),
  })
}
