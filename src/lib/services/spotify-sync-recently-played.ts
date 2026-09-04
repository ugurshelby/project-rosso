import 'server-only'

import { createServiceClient } from '@/lib/supabase/server'
import { ensureValidToken } from '@/lib/services/token-refresh'
import { refreshUserCorePackages } from '@/lib/services/user-packages-refresh'

export interface SyncRecentlyPlayedResult {
  outcome: 'success' | 'no_token' | 'rate_limited' | 'error' | 'skipped_debounced'
  eventsWritten: number
  latestPlayedAt: string | null
  error?: string
}

// Son tetiklenme zamanlarını bellek içi sakla (kullanıcı başına 60 sn debounce)
const _lastSyncMap = new Map<string, number>()
const SYNC_DEBOUNCE_MS = 60 * 1000

interface SpotifyTrackObject {
  id: string
  name: string
  duration_ms?: number
  artists?: Array<{ name: string }>
  album?: {
    images?: Array<{ url: string }>
  }
}

interface SpotifyPlayHistoryObject {
  track: SpotifyTrackObject
  played_at: string
}

interface SpotifyRecentlyPlayedResponse {
  items?: SpotifyPlayHistoryObject[]
}

async function resolveOrCreateTrack(
  supabase: Awaited<ReturnType<typeof createServiceClient>>,
  track: SpotifyTrackObject,
): Promise<string | null> {
  const spotifyId = track.id
  if (!spotifyId || !track.name) return null

  // 1. Mevcut kaydı ara
  const { data: existing, error: findErr } = await supabase
    .from('tracks')
    .select('id, image_url')
    .eq('spotify_id', spotifyId)
    .maybeSingle()

  if (findErr) {
    console.warn('[sync-recently-played] tracks tablosunda arama hatası:', findErr)
  }

  const artists = track.artists?.map((a) => a.name).filter(Boolean) ?? []
  const durationMs = track.duration_ms ?? 0
  const imageUrl = track.album?.images?.[0]?.url ?? null

  if (existing) {
    // Görsel eksikse ve yenisi varsa arka planda güncelle
    if (!existing.image_url && imageUrl) {
      void supabase.from('tracks').update({ image_url: imageUrl }).eq('id', existing.id)
    }
    return existing.id
  }

  // 2. Yeni track oluştur
  const { data: inserted, error: insertErr } = await supabase
    .from('tracks')
    .insert({
      spotify_id: spotifyId,
      title: track.name,
      artists,
      duration_ms: durationMs,
      image_url: imageUrl,
    })
    .select('id')
    .maybeSingle()

  if (insertErr) {
    // Eşzamanlı INSERT çakışması — tekrar oku
    const { data: retry } = await supabase
      .from('tracks')
      .select('id')
      .eq('spotify_id', spotifyId)
      .maybeSingle()

    if (retry) return retry.id
    console.error('[sync-recently-played] tracks INSERT başarısız:', track.name, insertErr)
    return null
  }

  return inserted?.id ?? null
}

/**
 * Kullanıcının Spotify son dinlenenler verisini doğrudan çeker ve veritabanına yazar.
 * Railway worker'a bağımlı olmadan, Next.js üzerinden kendi kendini onaran (self-healing)
 * kesintisiz senkronizasyon sağlar.
 */
export async function syncRecentlyPlayed(
  userId: string,
  options: { force?: boolean } = {},
): Promise<SyncRecentlyPlayedResult> {
  const now = Date.now()
  const lastSync = _lastSyncMap.get(userId) ?? 0

  if (!options.force && now - lastSync < SYNC_DEBOUNCE_MS) {
    return { outcome: 'skipped_debounced', eventsWritten: 0, latestPlayedAt: null }
  }

  _lastSyncMap.set(userId, now)

  try {
    const accessToken = await ensureValidToken(userId, 'spotify')
    if (!accessToken) {
      return { outcome: 'no_token', eventsWritten: 0, latestPlayedAt: null }
    }

    const res = await fetch('https://api.spotify.com/v1/me/player/recently-played?limit=50', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      signal: AbortSignal.timeout(10_000),
    })

    if (res.status === 429) {
      console.warn('[sync-recently-played] Spotify 429 rate limit alındı.')
      return { outcome: 'rate_limited', eventsWritten: 0, latestPlayedAt: null }
    }

    if (!res.ok) {
      const errText = await res.text()
      console.error(`[sync-recently-played] Spotify API hatası (${res.status}):`, errText)
      return {
        outcome: 'error',
        eventsWritten: 0,
        latestPlayedAt: null,
        error: `Spotify API error: ${res.status}`,
      }
    }

    const data = (await res.json()) as SpotifyRecentlyPlayedResponse
    const items = data.items ?? []
    if (items.length === 0) {
      return { outcome: 'success', eventsWritten: 0, latestPlayedAt: null }
    }

    const supabase = await createServiceClient()
    let eventsWritten = 0
    let latestPlayedAt: string | null = null

    for (const item of items) {
      const track = item.track
      if (!track) continue

      const playedAt = item.played_at
      if (!latestPlayedAt || playedAt > latestPlayedAt) {
        latestPlayedAt = playedAt
      }

      const trackId = await resolveOrCreateTrack(supabase, track)
      if (!trackId) continue

      // ZIP veya önceki akışla çakışmayı önlemek için +-5 saniye kontrolü
      const dt = new Date(playedAt)
      const lo = new Date(dt.getTime() - 5000).toISOString()
      const hi = new Date(dt.getTime() + 5000).toISOString()

      const { data: nearby } = await supabase
        .from('play_events')
        .select('id')
        .eq('user_id', userId)
        .eq('track_id', trackId)
        .gte('played_at', lo)
        .lte('played_at', hi)
        .limit(1)

      if (nearby && nearby.length > 0) {
        continue
      }

      // play_event kaydını yaz
      const { error: playErr } = await supabase
        .from('play_events')
        .upsert(
          {
            user_id: userId,
            track_id: trackId,
            played_at: playedAt,
            platform: 'spotify',
            source: 'api_realtime',
            ms_played: track.duration_ms ?? 0,
          },
          { onConflict: 'user_id,played_at,track_id' },
        )

      if (!playErr) {
        eventsWritten++
      }
    }

    // platform_connections damgasını güncelle
    if (latestPlayedAt) {
      await supabase
        .from('platform_connections')
        .update({
          last_recently_played_sync_at: latestPlayedAt,
        })
        .eq('user_id', userId)
        .eq('platform', 'spotify')
    }

    // Yeni şarkılar yazıldıysa çekirdek paketleri ve taste "Right now" şeridini arka planda tazele
    if (eventsWritten > 0) {
      void refreshUserCorePackages(userId)
    }

    return { outcome: 'success', eventsWritten, latestPlayedAt }
  } catch (err) {
    console.error('[sync-recently-played] Beklenmeyen hata:', err)
    return {
      outcome: 'error',
      eventsWritten: 0,
      latestPlayedAt: null,
      error: err instanceof Error ? err.message : 'Unknown error',
    }
  }
}
