import { NextResponse, type NextRequest } from 'next/server'
import { runPlaylistRefresh } from '@/lib/services/playlist-refresh'
import { timingSafeEqualString } from '@/lib/security/timing-safe-equal'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/**
 * Supabase pg_cron Tetikli Playlist Tazeleme Endpoint'i.
 *
 * 01-yillik-kontrolsuz-calisma-plani.md devamı (2026-09-16) — eskiden
 * GitHub Actions/Python'da yaşayan playlist_refresh (api_gate rate-limit
 * mantığı dahil), Efendim'in açık kararıyla TS'e taşındı. Triggered by
 * rosso-playlist-refresh-cron.
 *
 * Security: Diğer /api/cron/* route'larıyla aynı — Bearer CRON_SECRET.
 */
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization')
  const expectedSecret = process.env.CRON_SECRET || process.env.WORKER_SHARED_SECRET

  if (!expectedSecret) {
    console.error('[cron/playlist-refresh] Server misconfiguration: CRON_SECRET missing.')
    return NextResponse.json({ error: 'Server misconfiguration: CRON_SECRET missing' }, { status: 500 })
  }

  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null
  if (!timingSafeEqualString(token, expectedSecret)) {
    return NextResponse.json({ error: 'Unauthorized: Invalid cron secret' }, { status: 401 })
  }

  const startTime = Date.now()
  try {
    const result = await runPlaylistRefresh()
    return NextResponse.json({ ok: true, ...result, durationMs: Date.now() - startTime })
  } catch (err) {
    console.error('[cron/playlist-refresh] Unexpected error:', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    )
  }
}
