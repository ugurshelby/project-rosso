import { type NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { refreshYouTubeToken } from '@/lib/platform-auth'

export async function POST(_req: NextRequest): Promise<NextResponse> {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const supabase = await createClient()

  const { data: conn, error: fetchError } = await supabase
    .from('platform_connections')
    .select('refresh_token, token_expires')
    .eq('user_id', user.id)
    .eq('platform', 'yt_music')
    .eq('is_active', true)
    .single()

  if (fetchError || !conn?.refresh_token) {
    return NextResponse.json({ error: 'No active YouTube connection' }, { status: 404 })
  }

  // Token hâlâ geçerliyse erken dön (5 dakika tampon)
  if (conn.token_expires) {
    const expiresAt = new Date(conn.token_expires).getTime()
    if (expiresAt - Date.now() > 5 * 60 * 1000) {
      return NextResponse.json({ success: true, refreshed: false })
    }
  }

  const tokens = await refreshYouTubeToken(conn.refresh_token)
  if (!tokens) {
    return NextResponse.json({ error: 'Token refresh failed' }, { status: 502 })
  }

  const expiresAt = new Date(Date.now() + tokens.expires_in * 1000).toISOString()

  // Google genellikle yeni refresh_token döndürmez — döndürürse güncelle, yoksa eskiyi koru
  const updatePayload: {
    access_token: string
    token_expires: string
    refresh_token?: string
  } = {
    access_token: tokens.access_token,
    token_expires: expiresAt,
  }
  if (tokens.refresh_token) {
    updatePayload.refresh_token = tokens.refresh_token
  }

  const { error: updateError } = await supabase
    .from('platform_connections')
    .update(updatePayload)
    .eq('user_id', user.id)
    .eq('platform', 'yt_music')

  if (updateError) {
    return NextResponse.json({ error: 'DB update failed' }, { status: 500 })
  }

  return NextResponse.json({ success: true, refreshed: true })
}
