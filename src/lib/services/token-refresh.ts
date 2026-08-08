import 'server-only'
import { encrypt, decrypt } from '@/lib/crypto/token-cipher'
import { createClient } from '@/lib/supabase/server'
import { serverEnv } from '@/lib/env.server'

// Refresh 5 dakika kala başlasın (ensureValidToken)
const REFRESH_THRESHOLD_MS = 5 * 60 * 1000
// Dashboard layout: 10 dakika kala proaktif yenile
const LAYOUT_REFRESH_BUFFER_MS = 10 * 60 * 1000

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

// ─── Public: ensure valid token ───────────────────────────────────────────────

// 2026-07-28 (plan 07): Rosso saf Spotify.
type Platform = 'spotify'

/**
 * Spotify token'ının geçerli olduğunu sağlar; süresi dolmak üzereyse refresh eder.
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
    const ok = await refreshSpotifyToken(userId, conn.refresh_token)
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

/**
 * Dashboard layout'tan çağrılır — token süresi dolmak üzereyse arka planda yeniler.
 * DB'deki şifreli token'ları decrypt/encrypt eder (platform-auth.ts bunu yapmıyordu → 400).
 */
export async function refreshPlatformTokensIfNeeded(userId: string): Promise<void> {
  const supabase = await createClient()
  const { data: conn } = await supabase
    .from('platform_connections')
    .select('platform, refresh_token, token_expires, is_active')
    .eq('user_id', userId)
    .eq('platform', 'spotify')
    .eq('is_active', true)
    .maybeSingle()

  if (!conn?.refresh_token || !conn.token_expires) return

  const expiresAt = new Date(conn.token_expires).getTime()
  if (expiresAt - Date.now() > LAYOUT_REFRESH_BUFFER_MS) return

  await refreshSpotifyToken(userId, conn.refresh_token)
}
