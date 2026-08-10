/**
 * Başkasının profili — FAZ 12.5.
 *
 * 🔴 ÖNCEKİ HÂL: `PublicProfileScreen` 27 satırlık iskeletti. **Social'da
 *    kartların açılmamasının sebebi buydu** — `onPress` vardı, rota vardı,
 *    gittiği yer boştu. Ders: rota sayımı parite ölçmez.
 *
 * Web karşılığı: `src/lib/social/profile.ts` → `/u/[username]`.
 *
 * ## 🔴 Neden tabloya DEĞİL, RPC'ye gidiyoruz (0251/0253 dersi)
 *
 * `user_taste_profile`, `user_top_strips`, `user_genre_vectors` ve
 * `user_stats_pkg` tablolarının RLS'i `user_id = auth.uid()`. Yani veri 33/34
 * profilde DOLU ama **sahibinden başkası okuyamıyor**. Doğrudan tablo sorgusu
 * `rows=0` döner — ve bu "veri yok" DEĞİL, "yetki yok" demektir. Web bu
 * yüzden `SECURITY DEFINER` RPC'lere geçti; RPC dar bir yüzey döndürür ve
 * `is_hidden` süzgeci RPC'nin İÇİNDEdir — çağıran unutsa da sızıntı olmaz.
 *
 * Mobil aynı yolu kullanır. Tabloya dönmek, kartları sessizce boşaltır.
 */

import { useQuery } from '@tanstack/react-query'
import { supabase } from './supabase'
import { cacheFor } from './cache-policy'

export interface PublicProfileTrack {
  rank: number
  trackId: string | null
  title: string
  artist: string | null
}

export interface PublicProfile {
  userId: string
  username: string
  displayName: string | null
  bio: string | null
  age: number | null
  city: string | null
  country: string | null
  university: string | null
  occupation: string | null
  zodiac: string | null
  /** Taste kimliği — 3-5 kelime. */
  identityWords: string[]
  topTracks: PublicProfileTrack[]
  listeningMinutes1y: number
  uniqueArtists: number
  uniqueTracks: number
  genres: Array<{ genre: string; play_count: number }>
  followers: number
  following: number
  /** Görüntüleyen bu kişiyi takip ediyor mu? */
  viewerFollows: boolean
  /** Kendi profilim mi? (düzenleme yetkisi burada, görünürlük değil) */
  isSelf: boolean
}

/**
 * Public profil — tek hook, altı kaynak paralel.
 *
 * ⚠ `null` dönüşü "profil yok ya da erişilemez" demektir; çağıran `EmptyState`
 *   gösterir. Web `notFound()` atıyor, mobilde 404 diye bir yüzey yok.
 */
export function usePublicProfile(username: string | null) {
  return useQuery({
    queryKey: ['public-profile', username?.toLowerCase() ?? null],
    enabled: Boolean(username),
    queryFn: async (): Promise<PublicProfile | null> => {
      if (!username) return null
      const normalized = username.trim().toLowerCase()
      if (!normalized) return null

      const { data: viewerRes } = await supabase.auth.getUser()
      const viewerId = viewerRes.user?.id ?? null

      /*
       * ⚠ `social_profiles_public` bir GÖRÜNÜM (view) ve `security_invoker`
       *   **false** olmalı (hafızadaki bug kaydı). Buraya `social_profiles`
       *   yazmak yetki duvarına çarpardı.
       */
      const { data: prof, error } = await supabase
        .from('social_profiles_public')
        .select(
          'user_id, username, display_name, bio, age, zodiac, city, country, university, occupation',
        )
        /*
         * 🔐 S2 (2026-08-10): `.ilike()` → `.eq()` — web ile aynı düzeltme.
         * `%` joker olarak yorumlanıyordu (canlıda 34 satır). Kolon
         * `citext` olduğu için `.eq()` yine büyük/küçük harf duyarsız;
         * davranış değişmiyor, yalnız joker kapanıyor.
         */
        .eq('username', normalized)
        .maybeSingle()

      if (error) throw error
      if (!prof?.user_id) return null

      const profileUserId = prof.user_id as string
      const isSelf = viewerId === profileUserId

      // Altı kaynak PARALEL — hiçbiri diğerini beklemez (plan 3.10).
      const [wordsRes, stripsRes, statsRes, followerRes, followingRes, viewerFollowsRes] =
        await Promise.all([
          supabase.rpc('get_public_identity_words', { p_user_id: profileUserId }),
          supabase.rpc('get_public_top_strips', { p_user_id: profileUserId }),
          supabase.rpc('get_public_profile_stats', { p_user_id: profileUserId }),
          supabase
            .from('follows')
            .select('follower_id', { count: 'exact', head: true })
            .eq('followee_id', profileUserId),
          supabase
            .from('follows')
            .select('followee_id', { count: 'exact', head: true })
            .eq('follower_id', profileUserId),
          viewerId && !isSelf
            ? supabase
                .from('follows')
                .select('follower_id')
                .eq('follower_id', viewerId)
                .eq('followee_id', profileUserId)
                .maybeSingle()
            : Promise.resolve({ data: null }),
        ])

      type WordsRow = { identity_words: string[] | null }
      type StripRow = {
        rank: number | string
        track_id: string | null
        title: string | null
        artist: string | null
      }
      type StatsRow = {
        listening_minutes_1y: number | null
        unique_artists: number | null
        unique_tracks: number | null
        genres: unknown
      }

      const words = ((wordsRes.data ?? []) as WordsRow[])[0]?.identity_words ?? []
      const strips = (stripsRes.data ?? []) as StripRow[]
      const stats = ((statsRes.data ?? []) as StatsRow[])[0]

      /** `genres` jsonb geliyor — biçimi doğrulanmadan tipe zorlanmaz. */
      const genres = Array.isArray(stats?.genres)
        ? (stats.genres as unknown[]).flatMap((g) => {
            if (typeof g !== 'object' || g === null) return []
            const o = g as Record<string, unknown>
            if (typeof o.genre !== 'string') return []
            return [{ genre: o.genre, play_count: Number(o.play_count ?? 0) }]
          })
        : []

      return {
        userId: profileUserId,
        username: (prof.username as string) ?? normalized,
        displayName: (prof.display_name as string) ?? null,
        bio: (prof.bio as string) ?? null,
        age: (prof.age as number) ?? null,
        city: (prof.city as string) ?? null,
        country: (prof.country as string) ?? null,
        university: (prof.university as string) ?? null,
        occupation: (prof.occupation as string) ?? null,
        zodiac: (prof.zodiac as string) ?? null,
        identityWords: words,
        topTracks: strips.map((s) => ({
          rank: Number(s.rank),
          trackId: s.track_id,
          title: s.title ?? 'Bilinmeyen',
          artist: s.artist,
        })),
        listeningMinutes1y: Number(stats?.listening_minutes_1y ?? 0),
        uniqueArtists: Number(stats?.unique_artists ?? 0),
        uniqueTracks: Number(stats?.unique_tracks ?? 0),
        genres,
        followers: followerRes.count ?? 0,
        following: followingRes.count ?? 0,
        viewerFollows: Boolean(viewerFollowsRes.data),
        isSelf,
      }
    },
    ...cacheFor('social'),
  })
}
