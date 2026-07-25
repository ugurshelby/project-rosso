import 'server-only'

import { createClient } from '@/lib/supabase/server'
import { systemLog } from '@/lib/observability/logger'

/**
 * Katalog okuma katmanı — Track & Sanatçı detay sayfaları (migration 0068).
 *
 * ALBÜM YOK: canlı ölçüm (2026-07-11) tracks.album 0/11679, duration_ms 0/11679.
 * Albüm detay sayfası boş kabuk olurdu; albüm adları link de yapılmıyor.
 */

export interface TrackDetail {
  id: string
  title: string
  artists: string[]
  genres: string[]
  spotifyId: string | null
  playCount: number
  totalMinutes: number
  firstPlayed: string | null
  lastPlayed: string | null
  activeMonths: number
  playlistCount: number
}

export type TimelineBucket = 'day' | 'week' | 'month' | 'quarter'

export interface TrackTimelinePoint {
  month: string
  plays: number
  /** Kova genişliği (adaptif, migration 0130). Eski RPC dönmezse 'month'. */
  bucket_type: TimelineBucket
}

export interface ArtistDetail {
  name: string
  genres: string[]
  playCount: number
  totalMinutes: number
  trackCount: number
  firstPlayed: string | null
  lastPlayed: string | null
  activeMonths: number
}

export interface ArtistTopTrack {
  trackId: string
  title: string
  playCount: number
  minutes: number
}

export async function getTrackDetail(
  userId: string,
  trackId: string,
): Promise<TrackDetail | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_track_detail', {
    p_user_id: userId,
    p_track_id: trackId,
  })

  if (error) {
    void systemLog({
      operation: 'track_detail',
      userId,
      severity: 'warn',
      errorCode: 'track_detail_failed',
      errorMessage: error.message,
      relatedId: trackId,
    })
    return null
  }

  const row = data?.[0]
  if (!row) return null

  return {
    id: row.id,
    title: row.title,
    artists: row.artists ?? [],
    genres: row.genres ?? [],
    spotifyId: row.spotify_id,
    playCount: Number(row.play_count ?? 0),
    totalMinutes: Number(row.total_minutes ?? 0),
    firstPlayed: row.first_played,
    lastPlayed: row.last_played,
    activeMonths: Number(row.active_months ?? 0),
    playlistCount: Number(row.playlist_count ?? 0),
  }
}

export async function getTrackTimeline(
  userId: string,
  trackId: string,
): Promise<TrackTimelinePoint[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_track_timeline', {
    p_user_id: userId,
    p_track_id: trackId,
  })
  if (error || !data) return []
  return data.map((r) => ({
    month: r.month,
    plays: Number(r.plays ?? 0),
    // Geriye uyum: migration 0130 öncesi RPC bucket_type dönmez → 'month' varsay.
    bucket_type: ((r as { bucket_type?: string }).bucket_type ?? 'month') as TimelineBucket,
  }))
}

export async function getArtistDetail(
  userId: string,
  name: string,
): Promise<ArtistDetail | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_artist_detail', {
    p_user_id: userId,
    p_name: name,
  })

  if (error) {
    void systemLog({
      operation: 'artist_detail',
      userId,
      severity: 'warn',
      errorCode: 'artist_detail_failed',
      errorMessage: error.message,
    })
    return null
  }

  const row = data?.[0]
  // RPC her zaman bir satır döner (aggregate); hiç dinlenmemişse play_count = 0.
  // Bu durumda sanatçı bu kullanıcı için YOK demektir → 404.
  if (!row || Number(row.play_count ?? 0) === 0) return null

  return {
    name: row.name,
    genres: row.genres ?? [],
    playCount: Number(row.play_count ?? 0),
    totalMinutes: Number(row.total_minutes ?? 0),
    trackCount: Number(row.track_count ?? 0),
    firstPlayed: row.first_played,
    lastPlayed: row.last_played,
    activeMonths: Number(row.active_months ?? 0),
  }
}

export async function getArtistTopTracks(
  userId: string,
  name: string,
  limit = 10,
): Promise<ArtistTopTrack[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_artist_top_tracks', {
    p_user_id: userId,
    p_name: name,
    p_limit: limit,
  })
  if (error || !data) return []
  return data.map((r) => ({
    trackId: r.track_id,
    title: r.title,
    playCount: Number(r.play_count ?? 0),
    minutes: Number(r.minutes ?? 0),
  }))
}
