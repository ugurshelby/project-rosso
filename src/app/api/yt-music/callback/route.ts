import { type NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET(req: NextRequest): Promise<NextResponse> {
  const { searchParams, origin } = new URL(req.url)
  const code = searchParams.get('code')
  const state = searchParams.get('state')
  const error = searchParams.get('error')

  if (error) {
    return NextResponse.redirect(`${origin}/settings/platforms?error=yt_denied`)
  }

  if (!code || !state) {
    return NextResponse.redirect(`${origin}/settings/platforms?error=yt_invalid`)
  }

  // CSRF koruması: state cookie ile karşılaştır
  const storedState = req.cookies.get('yt_oauth_state')?.value
  if (!storedState || storedState !== state) {
    return NextResponse.redirect(`${origin}/settings/platforms?error=yt_state_mismatch`)
  }

  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.redirect(`${origin}/login`)
  }

  const clientId = process.env.YOUTUBE_CLIENT_ID
  const clientSecret = process.env.YOUTUBE_CLIENT_SECRET
  const redirectUri = process.env.YOUTUBE_REDIRECT_URI
  if (!clientId || !clientSecret || !redirectUri) {
    return NextResponse.redirect(`${origin}/settings/platforms?error=yt_config`)
  }

  // Authorization code → access + refresh token
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
      client_id: clientId,
      client_secret: clientSecret,
    }),
  })

  if (!tokenRes.ok) {
    return NextResponse.redirect(`${origin}/settings/platforms?error=yt_token_failed`)
  }

  const tokens = (await tokenRes.json()) as {
    access_token: string
    refresh_token?: string
    expires_in: number
  }

  const expiresAt = new Date(Date.now() + tokens.expires_in * 1000).toISOString()

  const supabase = await createClient()
  const { error: dbError } = await supabase
    .from('platform_connections')
    .upsert(
      {
        user_id: user.id,
        platform: 'yt_music',
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token ?? null,
        token_expires: expiresAt,
        is_active: true,
        connected_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,platform' },
    )

  if (dbError) {
    return NextResponse.redirect(`${origin}/settings/platforms?error=yt_db`)
  }

  const res = NextResponse.redirect(`${origin}/settings/platforms?connected=yt_music`)
  // State cookie'yi temizle
  res.cookies.set('yt_oauth_state', '', { maxAge: 0, path: '/api/yt-music' })
  return res
}
