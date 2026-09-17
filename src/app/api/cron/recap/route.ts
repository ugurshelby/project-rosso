import { NextResponse, type NextRequest } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { generateUserRecaps } from '@/lib/services/recap-generator'
import { timingSafeEqualString } from '@/lib/security/timing-safe-equal'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/**
 * Autonomous Recap Generation & Freezing Endpoint.
 *
 * Triggered by Supabase pg_cron (rosso-recap-cron).
 * Analyzes completed listening periods and freezes card payloads into public.recaps.
 */
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization')
  const expectedSecret = process.env.CRON_SECRET || process.env.WORKER_SHARED_SECRET

  if (!expectedSecret) {
    console.error('[cron/recap] Server misconfiguration: CRON_SECRET missing.')
    return NextResponse.json(
      { error: 'Server misconfiguration: CRON_SECRET missing' },
      { status: 500 }
    )
  }

  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null
  if (!timingSafeEqualString(token, expectedSecret)) {
    return NextResponse.json(
      { error: 'Unauthorized: Invalid cron secret' },
      { status: 401 }
    )
  }

  const startTime = Date.now()
  const supabase = await createServiceClient()

  // Get active users who have listening history
  const { data: userIds, error: userErr } = await supabase.rpc('recap_user_ids')

  if (userErr) {
    console.error('[cron/recap] Failed to fetch user IDs:', userErr.message)
    return NextResponse.json({ error: userErr.message }, { status: 500 })
  }

  const users = (userIds as string[] | null) || []
  const results = []
  let totalRecapsWritten = 0

  for (const uid of users) {
    try {
      const res = await generateUserRecaps(uid)
      totalRecapsWritten += res.recapsWritten
      results.push(res)
    } catch (err) {
      console.error(`[cron/recap] Error generating recaps for user ${uid}:`, err)
      results.push({
        userId: uid,
        recapsProcessed: 0,
        recapsWritten: 0,
        errors: [err instanceof Error ? err.message : String(err)],
      })
    }
  }

  return NextResponse.json({
    ok: true,
    usersCount: users.length,
    totalRecapsWritten,
    results,
    durationMs: Date.now() - startTime,
  })
}
