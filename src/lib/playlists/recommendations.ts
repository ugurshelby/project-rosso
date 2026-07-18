import 'server-only'
import { createClient } from '@/lib/supabase/server'
import { systemLog } from '@/lib/observability/logger'

/**
 * FAZ 7 (B21) — Playlist öneri motoru.
 *
 * "Bu listeyi sevdiysen, zaten sevdiğin şu şarkılar da buraya ait." + (v1.1,
 * 2026-07-18) "sevdiğin sanatçıların henüz keşfetmediğin şarkıları."
 *
 * 1. öncelik: kullanıcının KENDİ dinleme geçmişinden, playlist DNA'sına uyan
 * şarkılar (kanıtlı zemin — audio-feature yok, uydurma öneri yapmıyoruz).
 * 2. öncelik (v1, katalog-sınırlı): playlist'in top sanatçılarının, kullanıcının
 * hiç dinlemediği ama `tracks` kataloğunda zaten var olan başka şarkıları —
 * `reason: 'artist_discovery'` ile işaretlenir, skoru her zaman 1. önceliğin
 * altında kalır.
 *
 * Skor = (IDF ağırlıklı tür yakınlığı) × ln(1 + çalma sayısı), sanatçı başına 1.
 * Ayrıntı: migration 0064, 0114.
 */

export interface PlaylistRecommendation {
  trackId: string
  title: string
  artists: string[]
  album: string | null
  spotifyId: string | null
  genres: string[]
  playCount: number
  /** 'loved' = zaten dinlediğin, 'artist_discovery' = sevdiğin sanatçının keşfetmediğin şarkısı. */
  reason: 'loved' | 'artist_discovery'
}

export async function getPlaylistRecommendations(
  userId: string,
  playlistId: string,
  limit = 5,
): Promise<PlaylistRecommendation[]> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('get_playlist_recommendations', {
      p_user_id: userId,
      p_playlist_id: playlistId,
      p_limit: limit,
    })
    if (error) throw error

    return (data ?? []).map((r) => ({
      trackId: r.track_id,
      title: r.title,
      artists: r.artists ?? [],
      album: r.album,
      spotifyId: r.spotify_id,
      genres: r.genres ?? [],
      playCount: r.play_count,
      reason: r.reason === 'artist_discovery' ? 'artist_discovery' : 'loved',
    }))
  } catch (err) {
    // Öneriler süs; patlarsa sayfa yine açılmalı. Ama sessizce yutmuyoruz (B19) —
    // bölüm sürekli boş görünürse nedenini burada bulacağız.
    void systemLog({
      operation: 'playlist_recommendations',
      userId,
      severity: 'warn',
      errorCode: 'recommendations_failed',
      errorMessage: err instanceof Error ? err.message : String(err),
      relatedId: playlistId,
    })
    return []
  }
}
