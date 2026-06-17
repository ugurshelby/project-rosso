import 'server-only'
import { createClient } from '@/lib/supabase/server'
import { encrypt, decrypt } from '@/lib/crypto/token-cipher'
import { getAppleDeveloperToken } from './jwt'

const APPLE_API = 'https://api.music.apple.com/v1'

// ─── Types ──────────────────────────────────────────────────────────────────

export interface AppleMusicTrack {
  id: string
  type: 'songs'
  attributes: {
    name: string
    artistName: string
    albumName: string
    durationInMillis: number
    isrc?: string
    genreNames: string[]
  }
}

export interface AppleMusicPlaylist {
  id: string
  type: 'library-playlists'
  attributes: {
    name: string
    description?: { standard?: string }
    trackCount?: number
  }
}

export interface ConnectionStatus {
  connected: boolean
  subscriptionActive: boolean
  storefront: string | null
  reAuthRequired: boolean
  lastSyncedAt: string | null
}

// ─── Internal helpers ────────────────────────────────────────────────────────

async function appleRequest<T>(
  path: string,
  musicUserToken: string,
  options: RequestInit = {},
): Promise<T> {
  const developerToken = await getAppleDeveloperToken()

  const res = await fetch(`${APPLE_API}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${developerToken}`,
      'Music-User-Token': musicUserToken,
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  })

  if (res.status === 401) {
    throw new AppleReAuthError('Apple Music token expired — re-auth required')
  }

  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new Error(`Apple Music API ${res.status}: ${body}`)
  }

  return res.json() as Promise<T>
}

export class AppleReAuthError extends Error {
  readonly type = 'APPLE_REAUTH_REQUIRED'
}

/** Marks user's Apple connection as needing re-auth; clears music_user_token. */
async function flagReAuth(userId: string): Promise<void> {
  const supabase = await createClient()
  await supabase
    .from('platform_connections')
    .update({ apple_reauth_required: true, music_user_token: null, is_active: false })
    .eq('user_id', userId)
    .eq('platform', 'apple_music')
}

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Checks subscription status and stores connection.
 * Called after MusicKit JS delivers the musicUserToken.
 */
export async function connectAppleMusic(
  userId: string,
  musicUserToken: string,
): Promise<{ subscriptionActive: boolean; storefront: string | null }> {
  const developerToken = await getAppleDeveloperToken()

  // Subscription check
  const subRes = await fetch(`${APPLE_API}/me/subscription`, {
    headers: {
      Authorization: `Bearer ${developerToken}`,
      'Music-User-Token': musicUserToken,
    },
  })

  const subscriptionActive = subRes.ok
  let storefront: string | null = null

  if (subscriptionActive) {
    try {
      const subData = (await subRes.json()) as { data?: Array<{ attributes?: { storefront?: string } }> }
      storefront = subData.data?.[0]?.attributes?.storefront ?? null
    } catch {
      // ignore parse errors — subscription is still active
    }
  }

  if (!storefront) {
    // Fallback: get storefront from account
    try {
      const sfRes = await fetch(`${APPLE_API}/me/storefront`, {
        headers: {
          Authorization: `Bearer ${developerToken}`,
          'Music-User-Token': musicUserToken,
        },
      })
      if (sfRes.ok) {
        const sfData = (await sfRes.json()) as { data?: Array<{ id?: string }> }
        storefront = sfData.data?.[0]?.id ?? null
      }
    } catch {
      // storefront remains null — not critical
    }
  }

  const encryptedToken = encrypt(musicUserToken)
  const supabase = await createClient()

  await supabase.from('platform_connections').upsert(
    {
      user_id: userId,
      platform: 'apple_music',
      music_user_token: encryptedToken,
      subscription_active: subscriptionActive,
      storefront,
      apple_reauth_required: false,
      is_active: true,
      connected_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,platform' },
  )

  return { subscriptionActive, storefront }
}

/** Disconnects Apple Music — clears tokens. */
export async function disconnectAppleMusic(userId: string): Promise<void> {
  const supabase = await createClient()
  await supabase
    .from('platform_connections')
    .update({
      music_user_token: null,
      apple_reauth_required: false,
      is_active: false,
      subscription_active: null,
    })
    .eq('user_id', userId)
    .eq('platform', 'apple_music')
}

/** Returns Apple Music connection status for a user. */
export async function getConnectionStatus(userId: string): Promise<ConnectionStatus> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('platform_connections')
    .select('is_active, subscription_active, storefront, apple_reauth_required, last_synced_at')
    .eq('user_id', userId)
    .eq('platform', 'apple_music')
    .single()

  if (!data) {
    return { connected: false, subscriptionActive: false, storefront: null, reAuthRequired: false, lastSyncedAt: null }
  }

  return {
    connected: data.is_active ?? false,
    subscriptionActive: data.subscription_active ?? false,
    storefront: data.storefront ?? null,
    reAuthRequired: data.apple_reauth_required ?? false,
    lastSyncedAt: data.last_synced_at ?? null,
  }
}

/** Gets recently played tracks from Apple Music. */
export async function getRecentlyPlayed(
  userId: string,
  limit = 25,
): Promise<AppleMusicTrack[]> {
  const supabase = await createClient()
  const { data: conn } = await supabase
    .from('platform_connections')
    .select('music_user_token, subscription_active')
    .eq('user_id', userId)
    .eq('platform', 'apple_music')
    .eq('is_active', true)
    .single()

  if (!conn?.music_user_token) return []
  if (!conn.subscription_active) return [] // library requires subscription

  const musicUserToken = decrypt(conn.music_user_token)

  try {
    const data = await appleRequest<{ data: AppleMusicTrack[] }>(
      `/me/recent/played/tracks?limit=${limit}`,
      musicUserToken,
    )
    return data.data ?? []
  } catch (err) {
    if (err instanceof AppleReAuthError) {
      await flagReAuth(userId)
    }
    return []
  }
}

/** Searches Apple Music catalog for a track (storefront fallback: tr → us). */
export async function searchCatalog(
  userId: string,
  query: string,
  storefront?: string,
): Promise<AppleMusicTrack[]> {
  const supabase = await createClient()
  const { data: conn } = await supabase
    .from('platform_connections')
    .select('music_user_token, storefront')
    .eq('user_id', userId)
    .eq('platform', 'apple_music')
    .eq('is_active', true)
    .single()

  if (!conn?.music_user_token) return []
  const musicUserToken = decrypt(conn.music_user_token)
  const sf = storefront ?? conn.storefront ?? 'us'

  try {
    const encoded = encodeURIComponent(query)
    const data = await appleRequest<{ results?: { songs?: { data: AppleMusicTrack[] } } }>(
      `/catalog/${sf}/search?term=${encoded}&types=songs&limit=10`,
      musicUserToken,
    )
    const results = data.results?.songs?.data ?? []

    // storefront fallback
    if (results.length === 0 && sf !== 'us') {
      const fallback = await appleRequest<{ results?: { songs?: { data: AppleMusicTrack[] } } }>(
        `/catalog/us/search?term=${encoded}&types=songs&limit=10&include=equivalents`,
        musicUserToken,
      )
      return fallback.results?.songs?.data ?? []
    }

    return results
  } catch (err) {
    if (err instanceof AppleReAuthError) {
      await flagReAuth(userId)
    }
    return []
  }
}

/** Creates a new playlist in the user's Apple Music library. */
export async function createPlaylist(
  userId: string,
  name: string,
  description?: string,
): Promise<string | null> {
  const supabase = await createClient()
  const { data: conn } = await supabase
    .from('platform_connections')
    .select('music_user_token, subscription_active')
    .eq('user_id', userId)
    .eq('platform', 'apple_music')
    .eq('is_active', true)
    .single()

  if (!conn?.music_user_token || !conn.subscription_active) return null
  const musicUserToken = decrypt(conn.music_user_token)

  try {
    const body = {
      attributes: { name, description: description ?? '' },
    }
    const data = await appleRequest<{ data: Array<{ id: string }> }>(
      '/me/library/playlists',
      musicUserToken,
      { method: 'POST', body: JSON.stringify(body) },
    )
    return data.data?.[0]?.id ?? null
  } catch (err) {
    if (err instanceof AppleReAuthError) {
      await flagReAuth(userId)
    }
    return null
  }
}
