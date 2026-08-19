import 'server-only'
import type { ResponseCookie } from 'next/dist/compiled/@edge-runtime/cookies'
import { ZAMAN_ASIMI_KIMLIK } from '@/lib/fetch/zaman-asimi'

/**
 * Güvenilir app origin. NEXT_PUBLIC_APP_URL env yoksa
 * dev'de 127.0.0.1:3847, production'da hata fırlatır.
 */
export function getAppOrigin(): string {
  const url = process.env.NEXT_PUBLIC_APP_URL
  if (url) return url.replace(/\/$/, '')
  if (process.env.NODE_ENV === 'development') return 'http://127.0.0.1:3847'
  throw new Error('NEXT_PUBLIC_APP_URL env is required in production')
}

/**
 * Env'e göre OAuth state cookie options üretir.
 * Production: sameSite none + secure (cross-origin redirect sonrası cookie korunur)
 * Dev: lax + insecure
 */
export function oauthCookieOptions(path: string): Partial<ResponseCookie> {
  const isProd = process.env.NODE_ENV === 'production'
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 600,
    path,
  }
}

/** Spotify access token'ı refresh token ile yeniler. Hata → null döner.
 *  Spotify bazen yeni refresh_token döndürmez — döndürürse sakla, yoksa eskiyi koru.
 *
 *  ⚠ DB'deki platform_connections token'ları şifrelidir — canlı yenileme için
 *  `@/lib/services/token-refresh` (`ensureValidToken` / `refreshPlatformTokensIfNeeded`)
 *  kullanın. Bu fonksiyon yalnızca düz (decrypt edilmiş) refresh token bekler.
 */
export async function refreshSpotifyToken(
  refreshToken: string,
): Promise<{ access_token: string; expires_in: number; refresh_token?: string } | null> {
  const clientId = process.env.SPOTIFY_CLIENT_ID
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET
  if (!clientId || !clientSecret) return null

  try {
    const res = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      }),
      // Zaman aşımı olmadan takılan bir token ucu isteği 300sn (Vercel
      // varsayılanı) asılı bırakır; `try/catch` bunu yakalamaz.
      signal: AbortSignal.timeout(ZAMAN_ASIMI_KIMLIK),
    })
    if (!res.ok) {
      // 400 = revoke/geçersiz grant (beklenen); 5xx = geçici — revoke'da error gürültüsü yok
      if (res.status >= 500) {
        console.error('[platform-auth] token refresh reddedildi: HTTP', res.status)
      }
      return null
    }
    const data = (await res.json()) as { access_token: string; expires_in: number; refresh_token?: string }
    return {
      access_token: data.access_token,
      expires_in: data.expires_in,
      ...(data.refresh_token ? { refresh_token: data.refresh_token } : {}),
    }
  } catch (err) {
    console.error('[platform-auth] token refresh ağ hatası:', err)
    return null
  }
}

/** Google/YT Music access token'ı refresh token ile yeniler. Hata → null döner.
 *  Google genellikle yeni refresh_token döndürmez — döndürürse sakla, yoksa eskiyi koru.
 */
export async function refreshYouTubeToken(
  refreshToken: string,
): Promise<{ access_token: string; expires_in: number; refresh_token?: string } | null> {
  const clientId = process.env.YOUTUBE_CLIENT_ID
  const clientSecret = process.env.YOUTUBE_CLIENT_SECRET
  if (!clientId || !clientSecret) return null

  try {
    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: clientId,
        client_secret: clientSecret,
      }),
      signal: AbortSignal.timeout(ZAMAN_ASIMI_KIMLIK),
    })
    if (!res.ok) {
      // 400 = revoke/geçersiz grant (beklenen); 5xx = geçici — revoke'da error gürültüsü yok
      if (res.status >= 500) {
        console.error('[platform-auth] token refresh reddedildi: HTTP', res.status)
      }
      return null
    }
    const data = (await res.json()) as { access_token: string; expires_in: number; refresh_token?: string }
    return {
      access_token: data.access_token,
      expires_in: data.expires_in,
      ...(data.refresh_token ? { refresh_token: data.refresh_token } : {}),
    }
  } catch (err) {
    console.error('[platform-auth] token refresh ağ hatası:', err)
    return null
  }
}
