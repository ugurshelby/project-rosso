import { type NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getAppOrigin, oauthCookieOptions } from '@/lib/platform-auth'

// Tam scope zorunlu: ytmusicapi'nin iç uçları (get_history, playlist
// oluşturma vb. — src/lib/migration/engine.ts'in varsaydığı scope)
// 'youtube.readonly' ile 403 "insufficient authentication scopes" veriyor
// (canlı keşif, 2026-07-03).
const YOUTUBE_SCOPES = 'https://www.googleapis.com/auth/youtube'

export async function GET(_req: NextRequest): Promise<NextResponse> {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const clientId = process.env.YOUTUBE_CLIENT_ID
  if (!clientId) {
    return NextResponse.json({ error: 'YouTube credentials not configured' }, { status: 500 })
  }

  const redirectUri = `${getAppOrigin()}/api/yt-music/callback`
  const state = crypto.randomUUID()

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: YOUTUBE_SCOPES,
    access_type: 'offline',
    prompt: 'consent',
    state,
  })

  const res = NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
    { status: 302 },
  )
  res.cookies.set('yt_oauth_state', state, oauthCookieOptions('/'))
  return res
}

export async function DELETE(_req?: NextRequest): Promise<NextResponse> {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const supabase = await createClient()
    const { error } = await supabase
      .from('platform_connections')
      .delete()
      .eq('user_id', user.id)
      .eq('platform', 'yt_music')
    if (error) throw error
    return NextResponse.json({ success: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Disconnect failed'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
