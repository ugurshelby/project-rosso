/**
 * Beğenilen şarkılar — FAZ 12.2.
 *
 * 🔴 ÖNCEKİ HÂL: `LikedSongsScreen` 20 satırlık iskeletti ve `PreparingState`
 *    gösteriyordu. Ölçüm (2026-08-09, canlı DB): kullanıcının **2.686 beğenisi
 *    var** ve `liked_songs_page` RPC'si çalışıyor. Mesaj yalandı (§19.7).
 *
 * Web karşılığı: `src/lib/library/liked-songs.ts` → `/playlists/liked`.
 *
 * ⚠ Neden RPC, neden `.select()` değil: web'in kendi yorumu sebebi yazıyor —
 *   Supabase REST **~1000 satırda sessizce kırpıyor**, `.limit(100000)` bile
 *   kurtarmıyor ve **hata vermiyor**. 2.686 beğeniyi REST ile çekmek, yanlış
 *   toplamı doğruymuş gibi göstermek olurdu. Sıralama + sayfalama DB'de.
 */

import { useInfiniteQuery } from '@tanstack/react-query'
import { supabase } from './supabase'
import { cacheFor } from './cache-policy'

/**
 * Sıralama anahtarları — **canlıdan doğrulandı**, tahmin değil
 * (`src/lib/library/liked-songs.ts:15` ve RPC imzası).
 *
 * ⚠ Yanlış bir değer göndermek hata VERMEZ; RPC varsayılan dala düşer ve
 *   kullanıcı "sıralama çalışmıyor" görür. Bu yüzden tip burada kapatılıyor.
 */
export type LikedSort = 'liked_desc' | 'liked_asc' | 'plays_desc' | 'title_asc'

export const LIKED_SORT_LABEL: Record<LikedSort, string> = {
  liked_desc: 'Yeni',
  liked_asc: 'Eski',
  plays_desc: 'Çok çalınan',
  title_asc: 'Ada göre',
}

export interface LikedSong {
  trackId: string
  spotifyId: string | null
  title: string
  artistName: string
  imageUrl: string | null
  likedAt: string | null
  playCount: number
}

const SAYFA = 50

/**
 * Beğenilen şarkılar — sonsuz kaydırma (M1).
 *
 * ⚠ Sözleşme canlıdan ÖLÇÜLDÜ (2026-08-09):
 *   `liked_songs_page(p_user_id uuid, p_limit int, p_offset int, p_sort text)`
 *   → `(track_id uuid, spotify_id text, title text, artist_name text,
 *      image_url text, liked_at timestamptz, play_count bigint,
 *      total_count bigint)`
 *
 * `total_count` HER satırda aynı değeri taşır (ayrı bir COUNT turu olmasın
 * diye) — ilk satırdan okunur.
 */
export function useLikedSongs(sort: LikedSort = 'liked_desc') {
  return useInfiniteQuery({
    // ⚠ `sort` anahtarda: yoksa sıralama değiştiğinde React Query aynı
    //   cache'i döndürür (FAZ 11.1c'de düzelttiğimiz kırığın aynısı).
    queryKey: ['liked-songs', sort],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const { data: userRes } = await supabase.auth.getUser()
      const userId = userRes.user?.id
      if (!userId) return { items: [] as LikedSong[], total: 0, offset: pageParam }

      const { data, error } = await supabase.rpc('liked_songs_page', {
        p_user_id: userId,
        p_limit: SAYFA,
        p_offset: pageParam,
        p_sort: sort,
      })
      if (error) throw error

      type Row = {
        track_id: string
        spotify_id: string | null
        title: string | null
        artist_name: string | null
        image_url: string | null
        liked_at: string | null
        play_count: number | string | null
        total_count: number | string | null
      }

      const rows = (data ?? []) as Row[]
      return {
        total: Number(rows[0]?.total_count ?? 0),
        offset: pageParam,
        items: rows.map((r) => ({
          trackId: r.track_id,
          spotifyId: r.spotify_id,
          title: r.title ?? 'Bilinmeyen şarkı',
          artistName: r.artist_name ?? 'Bilinmeyen sanatçı',
          imageUrl: r.image_url,
          likedAt: r.liked_at,
          playCount: Number(r.play_count ?? 0),
        })),
      }
    },
    getNextPageParam: (son) => {
      const okunan = son.offset + son.items.length
      // Kısa sayfa geldiyse son sayfadayız — fazladan boş tur atmayalım.
      if (son.items.length < SAYFA || okunan >= son.total) return undefined
      return okunan
    },
    ...cacheFor('library'),
  })
}
