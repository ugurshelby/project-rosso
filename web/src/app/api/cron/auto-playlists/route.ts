import { NextResponse, type NextRequest } from 'next/server'
import { runAutoPlaylists } from '@/lib/services/auto-playlist-generator'
import { timingSafeEqualString } from '@/lib/security/timing-safe-equal'
import { recordPipelineRun } from '@/lib/observability/pipeline-run'

export const dynamic = 'force-dynamic'
/*
 * 60 → 300 (2026-09-23): kurallar artık bütçeyle işleniyor ve kalanlar bir
 * sonraki saatlik çağrıya devrediliyor (bkz. `runAutoPlaylists`).
 */
export const maxDuration = 300

/** Bu süreden sonra yeni kural başlatılmaz (kural başına ~2-5 sn Spotify). */
const SURE_BUTCESI_MS = 240_000

/**
 * Autonomous Auto-Playlists Cron Endpoint.
 *
 * Triggered by Supabase pg_cron (rosso-auto-playlists-cron).
 * Processes active rules in auto_playlist_rules and generates fresh Spotify playlists.
 */
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization')
  const expectedSecret = process.env.CRON_SECRET

  if (!expectedSecret || !/^\S+$/.test(expectedSecret)) {
    console.error('[cron/auto-playlists] Server misconfiguration: invalid CRON_SECRET')
    return NextResponse.json(
      { error: 'Server misconfiguration: invalid CRON_SECRET' },
      { status: 500 }
    )
  }

  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null
  if (!timingSafeEqualString(token, expectedSecret)) {
    return NextResponse.json(
      { error: 'Unauthorized: Invalid cron secret' },
      { status: 401 }
    )
  }

  const startTime = Date.now()

  try {
    const res = await runAutoPlaylists(startTime + SURE_BUTCESI_MS)
    const empty = res.results.filter((run) => run.status === 'empty').length
    const partial = res.results.filter((run) => run.status === 'partial').length
    const failed = res.results.filter((run) => run.status === 'failed').length
    const skipped = res.results.filter((run) => run.status === 'skipped').length
    const outcome = partial > 0 || (failed > 0 && res.successful + empty > 0) ? 'partial'
      : failed > 0 ? 'error' : res.successful > 0 ? 'success' : 'empty'
    await recordPipelineRun({
      runType: 'auto_playlist', outcome, strict: true,
      stats: { rulesProcessed: res.rulesProcessed, successful: res.successful, empty, partial, failed, skipped, deadlineReached: res.deadlineReached },
    })
    return NextResponse.json({
      ok: failed + partial === 0,
      outcome,
      durationMs: Date.now() - startTime,
      ...res,
    }, { status: outcome === 'error' ? 500 : outcome === 'partial' ? 503 : 200 })
  } catch (err) {
    console.error('[cron/auto-playlists] Unexpected error:', err)
    await recordPipelineRun({
      runType: 'auto_playlist',
      outcome: 'error',
      error: err instanceof Error ? err.message : String(err),
    })
    return NextResponse.json({ error: 'Automatic playlist run failed' }, { status: 500 })
  }
}
