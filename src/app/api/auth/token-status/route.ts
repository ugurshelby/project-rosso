import { type NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

type PlatformStatus = {
  connected: boolean
  expiresAt: string | null
  needsRefresh: boolean
}

type TokenStatusResponse = {
  spotify: PlatformStatus | null
  yt_music: PlatformStatus | null
}

export async function GET(_req: NextRequest): Promise<NextResponse> {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const supabase = await createClient()
  const { data: connections } = await supabase
    .from('platform_connections')
    .select('platform, is_active, token_expires')
    .eq('user_id', user.id)
    .in('platform', ['spotify', 'yt_music'])

  function toStatus(
    conn: { is_active: boolean | null; token_expires: string | null } | undefined,
  ): PlatformStatus | null {
    if (!conn || !conn.is_active) return null
    const expiresAt = conn.token_expires
    const needsRefresh = expiresAt
      ? new Date(expiresAt).getTime() - Date.now() < 10 * 60 * 1000
      : false
    return { connected: true, expiresAt, needsRefresh }
  }

  const byPlatform = Object.fromEntries(
    (connections ?? []).map((c) => [c.platform, c]),
  )

  const result: TokenStatusResponse = {
    spotify: toStatus(byPlatform['spotify']),
    yt_music: toStatus(byPlatform['yt_music']),
  }

  return NextResponse.json(result)
}
