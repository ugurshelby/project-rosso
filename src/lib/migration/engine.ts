import 'server-only'
import { createClient } from '@/lib/supabase/server'
import type { Platform } from '@/types/database'

export type MigrationPlatform = 'spotify' | 'apple_music' | 'yt_music'

export interface UnmatchedTrack {
  raw_track_name: string
  raw_artist_name: string
  reason: 'no_isrc' | 'not_found' | 'platform_error'
}

export interface MigrationResult {
  jobId: string
  matched: number
  total: number
  unmatched: UnmatchedTrack[]
  status: 'completed' | 'partial' | 'failed'
}

export interface PlaylistTrackRow {
  position: number
  tracks: {
    id: string
    isrc: string | null
    title: string
    artists: string[]
    duration_ms: number | null
    spotify_id: string | null
  } | null
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function getPlaylistTracks(playlistId: string): Promise<PlaylistTrackRow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('playlist_tracks')
    .select(`
      position,
      tracks (
        id,
        isrc,
        title,
        artists,
        duration_ms,
        spotify_id
      )
    `)
    .eq('playlist_id', playlistId)
    .order('position')

  if (error) throw new Error(`Failed to load playlist tracks: ${error.message}`)
  return (data ?? []) as PlaylistTrackRow[]
}

export async function getUserTokens(
  userId: string,
  platform: MigrationPlatform,
): Promise<{ access_token?: string | null; music_user_token?: string | null; refresh_token?: string | null }> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('platform_connections')
    .select('access_token, music_user_token, refresh_token, is_active, subscription_active')
    .eq('user_id', userId)
    .eq('platform', platform)
    .single()

  if (!data?.is_active) throw new Error(`${platform} not connected`)
  if (platform === 'apple_music' && !data.subscription_active) {
    throw new Error('Apple Music subscription required')
  }

  // yt_music access_token/refresh_token DB'de şifreli saklanır (callback/route.ts).
  // Şifre çözülmeden worker'a gönderilirse ytmusicapi 'access_token' KeyError'ıyla patlar.
  if (platform === 'yt_music') {
    const { decrypt } = await import('@/lib/crypto/token-cipher')
    return {
      access_token: data.access_token ? decrypt(data.access_token) : data.access_token,
      music_user_token: data.music_user_token,
      refresh_token: data.refresh_token ? decrypt(data.refresh_token) : data.refresh_token,
    }
  }

  return {
    access_token: data.access_token,
    music_user_token: data.music_user_token,
    refresh_token: data.refresh_token,
  }
}

async function createTargetPlaylist(
  userId: string,
  target: MigrationPlatform,
  name: string,
): Promise<string> {
  if (target === 'apple_music') {
    const { createPlaylist } = await import('@/lib/services/apple-music')
    const id = await createPlaylist(userId, name)
    if (!id) throw new Error('Failed to create Apple Music playlist')
    return id
  }

  if (target === 'yt_music') {
    const { createYtPlaylist } = await import('@/lib/services/yt-music/client')
    const tokens = await getUserTokens(userId, 'yt_music')
    if (!tokens.access_token || !tokens.refresh_token) throw new Error('YT Music not connected')
    const oauthToken = {
      token_type: 'Bearer',
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      client_id: process.env.YOUTUBE_CLIENT_ID ?? '',
      client_secret: process.env.YOUTUBE_CLIENT_SECRET ?? '',
      scope: 'https://www.googleapis.com/auth/youtube',
    }
    const result = await createYtPlaylist(oauthToken, name)
    if (!result.available || !result.data.playlistId) {
      throw new Error('YT Music worker unavailable or playlist creation failed')
    }
    return result.data.playlistId
  }

  if (target === 'spotify') {
    const tokens = await getUserTokens(userId, 'spotify')
    if (!tokens.access_token) throw new Error('Spotify not connected')

    const supabase = await createClient()
    const { data: user } = await supabase.auth.getUser()
    if (!user.user) throw new Error('Not authenticated')

    const res = await fetch(
      `https://api.spotify.com/v1/users/${user.user.id}/playlists`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tokens.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name, public: false }),
      },
    )
    if (!res.ok) throw new Error(`Spotify create playlist error: ${res.status}`)
    const data = (await res.json()) as { id: string }
    return data.id
  }

  throw new Error(`Unknown target platform: ${target}`)
}

async function addTracksToTarget(
  userId: string,
  target: MigrationPlatform,
  targetPlaylistId: string,
  trackIds: string[], // platform-specific IDs
): Promise<void> {
  if (target === 'spotify') {
    const tokens = await getUserTokens(userId, 'spotify')
    if (!tokens.access_token) return

    // Spotify: max 100 per batch
    for (let i = 0; i < trackIds.length; i += 100) {
      const batch = trackIds.slice(i, i + 100)
      const uris = batch.map((id) => `spotify:track:${id}`)
      await fetch(`https://api.spotify.com/v1/playlists/${targetPlaylistId}/items`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tokens.access_token!}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ uris }),
      })
    }
    return
  }

  if (target === 'apple_music') {
    const tokens = await getUserTokens(userId, 'apple_music')
    if (!tokens.music_user_token) return
    const { decrypt } = await import('@/lib/crypto/token-cipher')
    const { getAppleDeveloperToken } = await import('@/lib/services/apple-music/jwt')
    const musicUserToken = decrypt(tokens.music_user_token)
    const developerToken = await getAppleDeveloperToken()

    // Apple: max 100 per request
    for (let i = 0; i < trackIds.length; i += 100) {
      const batch = trackIds.slice(i, i + 100)
      const tracks = batch.map((id) => ({ id, type: 'songs' }))
      await fetch(`https://api.music.apple.com/v1/me/library/playlists/${targetPlaylistId}/tracks`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${developerToken}`,
          'Music-User-Token': musicUserToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ data: tracks }),
      })
    }
    return
  }

  if (target === 'yt_music') {
    const { addYtPlaylistItems } = await import('@/lib/services/yt-music/client')
    const tokens = await getUserTokens(userId, 'yt_music')
    if (!tokens.access_token || !tokens.refresh_token) return
    const oauthToken = {
      token_type: 'Bearer',
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      client_id: process.env.YOUTUBE_CLIENT_ID ?? '',
      client_secret: process.env.YOUTUBE_CLIENT_SECRET ?? '',
      scope: 'https://www.googleapis.com/auth/youtube',
    }
    await addYtPlaylistItems(oauthToken, targetPlaylistId, trackIds)
  }
}

// ─── Track resolution ─────────────────────────────────────────────────────────

interface ResolvedTrack {
  platformId: string
  confidence: 'isrc' | 'fuzzy'
}

async function resolveOnSpotify(
  track: PlaylistTrackRow['tracks'],
  tokens: { access_token?: string | null },
): Promise<ResolvedTrack | null> {
  if (!track || !tokens.access_token) return null

  // 1. ISRC lookup
  if (track.isrc) {
    try {
      const res = await fetch(
        `https://api.spotify.com/v1/search?q=isrc:${track.isrc}&type=track&limit=1`,
        { headers: { Authorization: `Bearer ${tokens.access_token}` } },
      )
      if (res.ok) {
        const data = (await res.json()) as { tracks?: { items?: Array<{ id: string }> } }
        const id = data.tracks?.items?.[0]?.id
        if (id) return { platformId: id, confidence: 'isrc' }
      }
    } catch { /* fall through to fuzzy */ }
  }

  // 2. Fuzzy title+artist
  try {
    const q = encodeURIComponent(`track:${track.title} artist:${track.artists[0] ?? ''}`)
    const res = await fetch(
      `https://api.spotify.com/v1/search?q=${q}&type=track&limit=1`,
      { headers: { Authorization: `Bearer ${tokens.access_token}` } },
    )
    if (res.ok) {
      const data = (await res.json()) as { tracks?: { items?: Array<{ id: string }> } }
      const id = data.tracks?.items?.[0]?.id
      if (id) return { platformId: id, confidence: 'fuzzy' }
    }
  } catch { /* unmatched */ }

  return null
}

async function resolveOnApple(
  track: PlaylistTrackRow['tracks'],
  userId: string,
  storefront: string,
): Promise<ResolvedTrack | null> {
  if (!track) return null
  const { searchCatalog } = await import('@/lib/services/apple-music')

  // 1. ISRC via catalog search
  if (track.isrc) {
    try {
      const { getAppleDeveloperToken } = await import('@/lib/services/apple-music/jwt')
      const developerToken = await getAppleDeveloperToken()
      const res = await fetch(
        `https://api.music.apple.com/v1/catalog/${storefront}/songs?filter[isrc]=${track.isrc}&limit=1`,
        { headers: { Authorization: `Bearer ${developerToken}` } },
      )
      if (res.ok) {
        const data = (await res.json()) as { data?: Array<{ id: string }> }
        const id = data.data?.[0]?.id
        if (id) return { platformId: id, confidence: 'isrc' }
      }
    } catch { /* fall through */ }
  }

  // 2. Fuzzy
  const results = await searchCatalog(userId, `${track.title} ${track.artists[0] ?? ''}`, storefront)
  const id = results[0]?.id
  if (id) return { platformId: id, confidence: 'fuzzy' }
  return null
}

async function resolveOnYT(
  track: PlaylistTrackRow['tracks'],
  oauthToken: object,
): Promise<ResolvedTrack | null> {
  if (!track) return null
  const { searchYtSong } = await import('@/lib/services/yt-music/client')

  // YT Music has no ISRC — title+artist+ATV selection
  const result = await searchYtSong(oauthToken, track.title, track.artists[0] ?? '', track.duration_ms ?? undefined)
  if (!result.available || !result.data) return null
  return { platformId: result.data.videoId, confidence: 'fuzzy' }
}

// ─── Post-migration: opsiyonel otomatik senkron kuralı ────────────────────────

interface CreateSyncRuleParams {
  userId: string
  playlistId: string
  target: MigrationPlatform
  autoSync?: boolean
  migrationStatus: MigrationResult['status']
}

/**
 * Taşıma başarıyla tamamlandıysa ve kullanıcı autoSync istediyse, sync_rules'a
 * kayıt ekler (playlist_refresh cron'u bundan sonra bu playlist'i otomatik
 * hedef platforma senkronlar). Hata sync_rule bonus bir özellik olduğu için
 * yutulur — taşımanın kendisini başarısız saymaz.
 */
export async function createSyncRuleIfRequested(params: CreateSyncRuleParams): Promise<void> {
  const { userId, playlistId, target, autoSync, migrationStatus } = params
  if (!autoSync || migrationStatus !== 'completed') return

  const supabase = await createClient()
  const { error } = await supabase.from('sync_rules').insert({
    user_id: userId,
    playlist_id: playlistId,
    target_platforms: [target],
    conflict_policy: 'source_wins',
    enabled: true,
  })
  if (error) {
    console.warn('sync_rule oluşturma başarısız (taşıma etkilenmedi):', error.message)
  }
}

// ─── Main: migratePlaylist ────────────────────────────────────────────────────

export async function migratePlaylist(
  userId: string,
  playlistId: string,
  source: MigrationPlatform,
  target: MigrationPlatform,
  playlistName: string,
  options?: { autoSync?: boolean },
): Promise<MigrationResult> {
  const supabase = await createClient()

  // Create migration job
  const { data: job, error: jobErr } = await supabase
    .from('migration_jobs')
    .insert({
      user_id: userId,
      source,
      target,
      playlist_id: playlistId,
      status: 'running',
      started_at: new Date().toISOString(),
    })
    .select('id')
    .single()

  if (jobErr || !job) throw new Error('Failed to create migration job')
  const jobId = job.id

  const unmatched: UnmatchedTrack[] = []
  const resolvedIds: string[] = []

  try {
    const rows = await getPlaylistTracks(playlistId)
    const total = rows.length

    // Prefetch target tokens once
    const targetTokens = await getUserTokens(userId, target).catch(() => null)

    // Get Apple storefront if needed
    let appleStorefront = 'us'
    if (target === 'apple_music' || source === 'apple_music') {
      const { data: conn } = await supabase
        .from('platform_connections')
        .select('storefront')
        .eq('user_id', userId)
        .eq('platform', 'apple_music')
        .single()
      appleStorefront = conn?.storefront ?? 'us'
    }

    let ytOauthToken: object | null = null
    if (target === 'yt_music') {
      // refresh_token plain Google OAuth refresh token string'i.
      // ytmusicapi, tam OAuth token objesi bekler (access_token + refresh_token + client bilgileri).
      if (targetTokens?.access_token && targetTokens?.refresh_token) {
        ytOauthToken = {
          token_type: 'Bearer',
          access_token: targetTokens.access_token,
          refresh_token: targetTokens.refresh_token,
          client_id: process.env.YOUTUBE_CLIENT_ID ?? '',
          client_secret: process.env.YOUTUBE_CLIENT_SECRET ?? '',
          scope: 'https://www.googleapis.com/auth/youtube',
        }
      }
    }

    for (const row of rows) {
      const track = row.tracks
      if (!track) {
        unmatched.push({ raw_track_name: '(unknown)', raw_artist_name: '(unknown)', reason: 'no_isrc' })
        continue
      }

      let resolved: ResolvedTrack | null = null

      try {
        if (target === 'spotify') {
          resolved = await resolveOnSpotify(track, targetTokens ?? {})
        } else if (target === 'apple_music') {
          resolved = await resolveOnApple(track, userId, appleStorefront)
        } else if (target === 'yt_music' && ytOauthToken) {
          resolved = await resolveOnYT(track, ytOauthToken)
        }
      } catch {
        // platform error — track not found
      }

      if (resolved) {
        resolvedIds.push(resolved.platformId)
      } else {
        unmatched.push({
          raw_track_name: track.title,
          raw_artist_name: track.artists[0] ?? '',
          reason: track.isrc ? 'not_found' : 'no_isrc',
        })
      }
    }

    // Create playlist on target and add tracks
    const targetPlaylistId = await createTargetPlaylist(userId, target, playlistName)
    if (resolvedIds.length > 0) {
      await addTracksToTarget(userId, target, targetPlaylistId, resolvedIds)
    }

    const matched = resolvedIds.length
    const status: MigrationResult['status'] =
      matched === total ? 'completed' : matched > 0 ? 'partial' : 'failed'

    await supabase
      .from('migration_jobs')
      .update({
        status,
        matched,
        total,
        unmatched: unmatched as unknown as import('@/types/database').Json,
        completed_at: new Date().toISOString(),
      })
      .eq('id', jobId)

    await createSyncRuleIfRequested({
      userId,
      playlistId,
      target,
      autoSync: options?.autoSync,
      migrationStatus: status,
    })

    return { jobId, matched, total, unmatched, status }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Migration failed'
    await supabase
      .from('migration_jobs')
      .update({ status: 'failed', error_message: message, completed_at: new Date().toISOString() })
      .eq('id', jobId)
    throw err
  }
}

/** Fetches migration job status by ID (RLS: user only sees own jobs). */
export async function getMigrationJob(jobId: string) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('migration_jobs')
    .select('*')
    .eq('id', jobId)
    .single()

  if (error) return null
  return data
}

/** Lists recent migration jobs for the current user. */
export async function listMigrationJobs(limit = 20) {
  const supabase = await createClient()
  const { data } = await supabase
    .from('migration_jobs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit)
  return data ?? []
}
