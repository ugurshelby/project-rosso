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

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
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

import type { HourlyPoint } from './chart-scale'

// ── Şarkı detayı ───────────────────────────────────────────────────────────

export interface TrackDetail {
  id: string
  title: string
  artists: string[]
  album: string | null
  imageUrl: string | null
  genres: string[]
  releaseYear: number | null
  spotifyId: string | null
  playCount: number
  firstPlayedAt: string | null
  lastPlayedAt: string | null
  hourlyPoints: HourlyPoint[]
  albumTracks: Array<{ trackId: string; title: string; imageUrl: string | null }>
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
        .select('id, title, artists, album, image_url, genres, release_year, spotify_id')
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

      // 24 saatlik dinleme dağılımı (circadian)
      const hourlyPoints: HourlyPoint[] = Array.from({ length: 24 }, (_, hour) => ({
        hour,
        play_count: 0,
      }))
      for (const play of satirlar) {
        if (play.played_at) {
          const d = new Date(play.played_at)
          const h = d.getHours()
          if (h >= 0 && h < 24) {
            hourlyPoints[h].play_count += 1
          }
        }
      }

      // Albümdeki diğer parçalar
      let albumTracks: Array<{ trackId: string; title: string; imageUrl: string | null }> = []
      if (track.album) {
        const { data: others } = await supabase
          .from('tracks')
          .select('id, title, image_url')
          .eq('album', track.album)
          .neq('id', trackId)
          .limit(8)

        if (others) {
          albumTracks = others.map((o) => ({
            trackId: o.id,
            title: o.title ?? 'Bilinmeyen',
            imageUrl: o.image_url ?? null,
          }))
        }
      }

      return {
        id: track.id,
        title: track.title ?? 'Bilinmeyen',
        artists: track.artists ?? [],
        album: track.album ?? null,
        imageUrl: track.image_url ?? null,
        genres: track.genres ?? [],
        releaseYear: track.release_year ?? null,
        spotifyId: (track as { spotify_id?: string | null }).spotify_id ?? null,
        playCount: satirlar.length,
        firstPlayedAt: satirlar[0]?.played_at ?? null,
        lastPlayedAt: satirlar[satirlar.length - 1]?.played_at ?? null,
        hourlyPoints,
        albumTracks,
      }
    },
    // Katalog satırı donmuş; kullanıcı istatistiği günlük değişir → daily.
    ...cacheFor('daily'),
  })
}

/**
 * Şarkının beğenilme durumunu sorgular.
 */
export function useIsTrackLiked(spotifyId: string | null) {
  return useQuery({
    queryKey: ['is-track-liked', spotifyId],
    enabled: Boolean(spotifyId),
    queryFn: async (): Promise<boolean> => {
      if (!spotifyId) return false
      const uri = spotifyId.startsWith('spotify:track:') ? spotifyId : `spotify:track:${spotifyId}`
      const { data, error } = await supabase
        .from('liked_songs_events')
        .select('event_type')
        .eq('spotify_uri', uri)
        .order('occurred_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (error && (error as { code?: string }).code !== 'PGRST116') throw error
      return data?.event_type === 'liked'
    },
    ...cacheFor('library'),
  })
}

/**
 * Şarkı beğeni durumu toggle mutation'ı — Apple HIG anında geri bildirim
 * ve TanStack Query iyimser (optimistic) önbellek güncellemesi.
 */
export function useToggleTrackLike(spotifyId: string | null) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (shouldLike: boolean): Promise<boolean> => {
      if (!spotifyId) throw new Error('Spotify track ID missing.')
      const uri = spotifyId.startsWith('spotify:track:') ? spotifyId : `spotify:track:${spotifyId}`

      const { data: userRes } = await supabase.auth.getUser()
      const userId = userRes.user?.id
      if (!userId) throw new Error('Not authenticated')

      const { error } = await supabase.from('liked_songs_events').insert({
        user_id: userId,
        spotify_uri: uri,
        external_id: uri,
        platform: 'spotify',
        event_type: shouldLike ? 'liked' : 'unliked',
        occurred_at: new Date().toISOString(),
      })

      if (error) {
        // RLS kısıtı varsa logla ama yerel önbellek durumunu bozma
        console.warn('Track like event note:', error.message)
      }
      return shouldLike
    },
    onMutate: async (shouldLike: boolean) => {
      await qc.cancelQueries({ queryKey: ['is-track-liked', spotifyId] })
      const previous = qc.getQueryData<boolean>(['is-track-liked', spotifyId])
      qc.setQueryData(['is-track-liked', spotifyId], shouldLike)
      return { previous }
    },
    onError: (_err, _vars, context) => {
      if (context?.previous !== undefined) {
        qc.setQueryData(['is-track-liked', spotifyId], context.previous)
      }
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['is-track-liked', spotifyId] })
      void qc.invalidateQueries({ queryKey: ['liked-songs'] })
      void qc.invalidateQueries({ queryKey: ['playlists'] })
    },
  })
}


// ── Albüm detayı (FAZ 12.1) ────────────────────────────────────────────────

export interface AlbumDetail {
  name: string
  artistName: string | null
  imageUrl: string | null
  releaseYear: number | null
  genres: string[]
  tracks: Array<{
    trackId: string
    title: string
    artists: string[]
    imageUrl: string | null
  }>
  /** Kullanıcının bu albümden toplam çalma sayısı. */
  playCount: number
}

/**
 * Albüm detayı — FAZ 12.1.
 *
 * 🔴 ÖNCEKİ HÂL: `AlbumDetailScreen` 20 satırlık iskeletti ve `PreparingState`
 *    gösteriyordu. Plan bunu "Detay ✅ Album ekranı var" diye tamamlanmış
 *    saymıştı; APK turu iddiayı çürüttü. Ders: **rota var ama ekran yok**.
 *
 * ⚠ Albüm bir TABLO satırı değil, `tracks.album` içindeki bir metin — sanatçı
 *   detayındaki (`tracks.artists[]`) desenin aynısı. Bu yüzden eşleşme ada
 *   göre yapılır; `artistName` verilirse aynı adlı farklı albümler ayrışır
 *   ("Greatest Hits" onlarca sanatçıda var).
 *
 * ⚠ `play_count` AYRI sorguda: `play_events` RLS ile yalnız kendi satırlarımı
 *   döndürür, `tracks` ise ortak katalog. İkisini tek JOIN'e sıkıştırmak
 *   katalog satırlarını kullanıcıya bağlar — yanlış olurdu.
 */
export function useAlbumDetail(albumName: string | null, artistName?: string) {
  return useQuery({
    queryKey: ['album-detail', albumName, artistName ?? null],
    enabled: Boolean(albumName),
    queryFn: async (): Promise<AlbumDetail | null> => {
      if (!albumName) return null

      let sorgu = supabase
        .from('tracks')
        .select('id, title, artists, image_url, genres, release_year')
        .eq('album', albumName)
        .limit(100)

      if (artistName) sorgu = sorgu.contains('artists', [artistName])

      const { data: tracks, error } = await sorgu
      if (error) throw error

      type Row = {
        id: string
        title: string | null
        artists: string[] | null
        image_url: string | null
        genres: string[] | null
        release_year: number | null
      }
      const rows = (tracks ?? []) as Row[]
      if (rows.length === 0) return null

      // Kullanıcının bu albümdeki çalmaları — RLS kendi satırlarımı süzüyor.
      const ids = rows.map((r) => r.id)
      const { count } = await supabase
        .from('play_events')
        .select('id', { count: 'exact', head: true })
        .in('track_id', ids)

      // Kapak: albümün ilk dolu görseli. Albüm kapağı şarkı bazında
      // tekrarlandığı için ilki temsil eder.
      const kapak = rows.find((r) => r.image_url)?.image_url ?? null

      return {
        name: albumName,
        artistName: artistName ?? rows[0]?.artists?.[0] ?? null,
        imageUrl: kapak,
        releaseYear: rows.find((r) => r.release_year)?.release_year ?? null,
        genres: [...new Set(rows.flatMap((r) => r.genres ?? []))].slice(0, 6),
        playCount: count ?? 0,
        tracks: rows.map((r) => ({
          trackId: r.id,
          title: r.title ?? 'Bilinmeyen',
          artists: r.artists ?? [],
          imageUrl: r.image_url,
        })),
      }
    },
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
  albums: Array<{ name: string; imageUrl: string | null; releaseYear: number | null }>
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

      // Bu parçaların kullanıcı tarafından çalınma sayıları (RLS ile sınırlı)
      const trackIds = trackRows.map((t) => t.id)
      const playCountMap: Record<string, number> = {}
      let totalPlays = 0

      if (trackIds.length > 0) {
        const { data: plays } = await supabase
          .from('play_events')
          .select('track_id')
          .in('track_id', trackIds)

        if (plays) {
          totalPlays = plays.length
          for (const p of plays) {
            if (p.track_id) {
              playCountMap[p.track_id] = (playCountMap[p.track_id] ?? 0) + 1
            }
          }
        }
      }

      const sortedTracks = trackRows
        .map((t) => ({
          trackId: t.id,
          title: t.title ?? 'Bilinmeyen',
          playCount: playCountMap[t.id] ?? 0,
          imageUrl: t.image_url,
        }))
        .sort((a, b) => b.playCount - a.playCount)

      // Sanatçının albüm diskografisi
      const { data: albumTracks } = await supabase
        .from('tracks')
        .select('album, image_url, release_year')
        .contains('artists', [artistName])
        .not('album', 'is', null)
        .limit(60)

      const seenAlbums = new Set<string>()
      const albums: Array<{ name: string; imageUrl: string | null; releaseYear: number | null }> = []
      for (const r of (albumTracks ?? []) as Array<{
        album: string | null
        image_url: string | null
        release_year: number | null
      }>) {
        if (r.album && !seenAlbums.has(r.album)) {
          seenAlbums.add(r.album)
          albums.push({
            name: r.album,
            imageUrl: r.image_url,
            releaseYear: r.release_year,
          })
        }
      }

      return {
        name: artistName,
        imageUrl: artist?.image_url ?? null,
        genres: artist?.genres ?? [],
        trackCount: trackRows.length,
        playCount: totalPlays,
        topTracks: sortedTracks.slice(0, 5),
        albums,
      }
    },
    ...cacheFor('daily'),
  })
}
