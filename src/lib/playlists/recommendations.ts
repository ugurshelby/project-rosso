import 'server-only'
import { createClient } from '@/lib/supabase/server'
import { systemLog } from '@/lib/observability/logger'

/**
 * FAZ 7 (B21) — Playlist öneri motoru.
 *
 * "Bu listeyi sevdiysen, zaten sevdiğin şu şarkılar da buraya ait."
 *
 * Öneriler kullanıcının KENDİ dinleme geçmişinden gelir — keşfetmediği şarkıyı
 * önermiyoruz. Elimizde audio-feature yok ve Dev Mode'da "benzer sanatçı" ucu
 * kısıtlı; uydurma öneri yerine kanıtlı zemin: kullanıcı bunları zaten dinledi.
 *
 * Skor = (IDF ağırlıklı tür yakınlığı) × ln(1 + çalma sayısı), sanatçı başına 1.
 * Ayrıntı: migration 0064.
 */

export interface PlaylistRecommendation {
  trackId: string
  title: string
  artists: string[]
  album: string | null
  spotifyId: string | null
  genres: string[]
  playCount: number
}

export async function getPlaylistRecommendations(
  userId: string,
  playlistId: string,
  limit = 6,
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
