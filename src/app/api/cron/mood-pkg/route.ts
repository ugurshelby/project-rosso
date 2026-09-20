import { NextResponse, type NextRequest } from 'next/server'
import { runMoodPkgAndSync } from '@/lib/services/mood-pkg'
import { timingSafeEqualString } from '@/lib/security/timing-safe-equal'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/**
 * Supabase pg_cron Tetikli Mood Paketi + Haftalık Senkron Endpoint'i.
 *
 * 01-yillik-kontrolsuz-calisma-plani.md devamı (2026-09-16) — eskiden
 * GitHub Actions/Python'da yaşayan mood_pkg + mood_weekly_sync, mevcut
 * token-refresh altyapısını (ensureValidToken) kullanarak TS'e taşındı.
 * Triggered by rosso-mood-pkg-cron.
 *
 * Security: Diğer /api/cron/* route'larıyla aynı — Bearer CRON_SECRET.
 */
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization')
  const expectedSecret = process.env.CRON_SECRET || process.env.WORKER_SHARED_SECRET

  if (!expectedSecret) {
    console.error('[cron/mood-pkg] Server misconfiguration: CRON_SECRET missing.')
    return NextResponse.json({ error: 'Server misconfiguration: CRON_SECRET missing' }, { status: 500 })
  }

  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null
  if (!timingSafeEqualString(token, expectedSecret)) {
    return NextResponse.json({ error: 'Unauthorized: Invalid cron secret' }, { status: 401 })
  }

  const startTime = Date.now()
  try {
    const { moodPkg, weeklySync, yearPkg, userIntelligence, catalogEnrichment, editorial } = await runMoodPkgAndSync()
    return NextResponse.json({
      ok: true,
      moodPkg,
      weeklySync,
      yearPkg,
      userIntelligence,
      catalogEnrichment,
      editorial,
      durationMs: Date.now() - startTime,
    })
  } catch (err) {
    console.error('[cron/mood-pkg] Unexpected error:', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    )
  }
}
