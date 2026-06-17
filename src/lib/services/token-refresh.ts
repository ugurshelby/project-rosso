import 'server-only'
import { encrypt, decrypt } from '@/lib/crypto/token-cipher'
import { createClient } from '@/lib/supabase/server'
import { serverEnv } from '@/lib/env.server'

// Refresh 5 dakika kala başlasın
const REFRESH_THRESHOLD_MS = 5 * 60 * 1000

// ─── Spotify refresh ─────────────────────────────────────────────────────────

async function refreshSpotifyToken(
  userId: string,
  encryptedRefreshToken: string,
): Promise<boolean> {
  const refreshToken = decrypt(encryptedRefreshToken)
  const clientId = serverEnv.SPOTIFY_CLIENT_ID
  const clientSecret = serverEnv.SPOTIFY_CLIENT_SECRET

  if (!clientId || !clientSecret) {
    return false
  }

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64')
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    }),
  })

  if (!res.ok) return false

  const data = (await res.json()) as {
    access_token: string
    expires_in: number
    refresh_token?: string
  }

  const supabase = await createClient()
  const expiresAt = new Date(Date.now() + data.expires_in * 1000).toISOString()
  const newRefreshToken = data.refresh_token ? encrypt(data.refresh_token) : encryptedRefreshToken

  const { error } = await supabase
    .from('platform_connections')
    .update({
      access_token: encrypt(data.access_token),
      refresh_token: newRefreshToken,
      token_expires: expiresAt,
    })
    .eq('user_id', userId)
    .eq('platform', 'spotify')

  return !error
}

// ─── YouTube refresh ──────────────────────────────────────────────────────────

async function refreshYouTubeToken(
  userId: string,
  encryptedRefreshToken: string,
): Promise<boolean> {
  const refreshToken = decrypt(encryptedRefreshToken)
  const clientId = serverEnv.YOUTUBE_CLIENT_ID
  const clientSecret = serverEnv.YOUTUBE_CLIENT_SECRET

  if (!clientId || !clientSecret) {
    return false
  }

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
    }),
  })

  if (!res.ok) return false

  const data = (await res.json()) as {
    access_token: string
    expires_in: number
    refresh_token?: string
  }

  const supabase = await createClient()
  const expiresAt = new Date(Date.now() + data.expires_in * 1000).toISOString()
  const newRefreshToken = data.refresh_token ? encrypt(data.refresh_token) : encryptedRefreshToken

  const { error } = await supabase
    .from('platform_connections')
    .update({
      access_token: encrypt(data.access_token),
      refresh_token: newRefreshToken,
      token_expires: expiresAt,
    })
    .eq('user_id', userId)
    .eq('platform', 'yt_music')

  return !error
}

// ─── Apple re-auth ────────────────────────────────────────────────────────────

/**
 * Apple musicUserToken refresh akışı YOK (apple-critical §2).
 * 401 alındığında bu fonksiyon çağrılır:
 * - `apple_reauth_required` flag'i set edilir
 * - `music_user_token` temizlenir
 * - is_active false olur
 * Kullanıcı dashboard'dan bilgilendirilir.
 */
export async function flagAppleReAuth(userId: string): Promise<void> {
  const supabase = await createClient()
  await supabase
    .from('platform_connections')
    .update({ apple_reauth_required: true, music_user_token: null, is_active: false })
    .eq('user_id', userId)
    .eq('platform', 'apple_music')
}

// ─── Public: ensure valid token ───────────────────────────────────────────────

type Platform = 'spotify' | 'yt_music'

/**
 * Spotify veya YT token'ının geçerli olduğunu sağlar.
 * Süresi dolmak üzereyse refresh eder.
 * Apple burada YOK — Apple JWT stateless, musicUserToken refresh akışı yok.
 *
 * @returns Geçerli erişim token'ı (decrypted) veya null (bağlı değil / refresh başarısız).
 */
export async function ensureValidToken(
  userId: string,
  platform: Platform,
): Promise<string | null> {
  const supabase = await createClient()
  const { data: conn } = await supabase
    .from('platform_connections')
    .select('access_token, refresh_token, token_expires, is_active')
    .eq('user_id', userId)
    .eq('platform', platform)
    .single()

  if (!conn?.is_active || !conn.access_token) return null

  // Token süresi dolmak üzere mi?
  const needsRefresh =
    conn.token_expires
      ? new Date(conn.token_expires).getTime() - Date.now() < REFRESH_THRESHOLD_MS
      : false

  if (needsRefresh && conn.refresh_token) {
    const ok =
      platform === 'spotify'
        ? await refreshSpotifyToken(userId, conn.refresh_token)
        : await refreshYouTubeToken(userId, conn.refresh_token)

    if (!ok) return null

    // Re-fetch after refresh
    const { data: fresh } = await supabase
      .from('platform_connections')
      .select('access_token')
      .eq('user_id', userId)
      .eq('platform', platform)
      .single()

    return fresh?.access_token ? decrypt(fresh.access_token) : null
  }

  return decrypt(conn.access_token)
}
