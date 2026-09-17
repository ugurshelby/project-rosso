import { NextResponse, type NextRequest } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { syncRecentlyPlayed } from '@/lib/services/spotify-sync-recently-played'
import { refreshUserCorePackages } from '@/lib/services/user-packages-refresh'
import { timingSafeEqualString } from '@/lib/security/timing-safe-equal'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/**
 * Supabase pg_cron / Edge Triggered Spotify Background Sync Endpoint.
 *
 * Runs autonomously even when users have been inactive for weeks/months.
 * Protects scrobbles against Spotify's 50-track sliding window.
 *
 * Security:
 * Requires Bearer authorization matching CRON_SECRET or WORKER_SHARED_SECRET.
 */
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization')
  const expectedSecret = process.env.CRON_SECRET || process.env.WORKER_SHARED_SECRET

  if (!expectedSecret) {
    console.error('[cron/sync-spotify] Server misconfiguration: CRON_SECRET is missing.')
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

  // Find all users with Spotify connected (refresh_token must exist, is_active=true)
  const { data: rawConnections, error } = await supabase
    .from('platform_connections')
    .select('user_id, last_synced_at, is_active')
    .eq('platform', 'spotify')
    .not('refresh_token', 'is', null)

  if (error) {
    console.error('[cron/sync-spotify] Error querying platform connections:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // 1. Yalnızca is_active !== false olan bağlantılar
  const activeConnections = (rawConnections ?? []).filter(
    (c) => (c as { is_active?: boolean }).is_active !== false,
  )

  // 2. Ek Güvenlik: Allowlist / Organik Guard
  // Test profilleri spotify_allowlist_requests tablosunda yer almaz (yalnızca onaylı/aktif organik hesaplar).
  let allowedUserIds: Set<string> | null = null
  try {
    const { data: allowlistRows } = await supabase
      .from('spotify_allowlist_requests')
      .select('user_id')
      .in('status', ['approved', 'active'])

    if (allowlistRows && allowlistRows.length > 0) {
      allowedUserIds = new Set(allowlistRows.map((r) => r.user_id))
    }
  } catch {
    // allowlist tablosu henüz yoksa veya test mock'unda tanımlı değilse devam et
  }

  const candidateConnections = allowedUserIds
    ? activeConnections.filter((conn) => allowedUserIds.has(conn.user_id))
    : activeConnections

  // 3. Test hesapları (@rosso-test.local veya is_test=true) döngüye girmeden filtrelenir
  const connections: typeof candidateConnections = []
  for (const conn of candidateConnections) {
    if (supabase.auth?.admin?.getUserById) {
      try {
        const { data: userData } = await supabase.auth.admin.getUserById(conn.user_id)
        const u = userData?.user
        if (
          u?.user_metadata?.is_test === true ||
          u?.email?.toLowerCase().endsWith('@rosso-test.local')
        ) {
          continue // Test profili — Spotify API döngüsüne dahil edilmez
        }
      } catch {}
    }
    connections.push(conn)
  }

  if (!connections || connections.length === 0) {
    return NextResponse.json({
      ok: true,
      message: 'No active organic Spotify connections found.',
      usersProcessed: 0,
      totalEventsWritten: 0,
      durationMs: Date.now() - startTime,
    })
  }

  const results: {
    userId: string
    outcome: string
    eventsWritten: number
    error?: string
  }[] = []

  for (const conn of connections) {
    if ((conn as { is_active?: boolean }).is_active === false) {
      continue
    }

    try {
      const syncRes = await syncRecentlyPlayed(conn.user_id, { force: true })

      if (syncRes.outcome === 'rate_limited') {
        console.warn(`[cron/sync-spotify] Rate limit hit for user ${conn.user_id}. Stopping batch to protect quota.`)
        results.push({
          userId: conn.user_id,
          outcome: 'rate_limited',
          eventsWritten: 0,
          error: 'Spotify rate limited (429)',
        })
        break
      }

      if (syncRes.eventsWritten > 0) {
        try {
          await refreshUserCorePackages(conn.user_id, { force: true })
        } catch (refreshErr) {
          console.warn(`[cron/sync-spotify] Core packages refresh warning for ${conn.user_id}:`, refreshErr)
        }
      }

      results.push({
        userId: conn.user_id,
        outcome: syncRes.outcome,
        eventsWritten: syncRes.eventsWritten,
        error: syncRes.error,
      })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error(`[cron/sync-spotify] Failed to sync user ${conn.user_id}:`, msg)
      results.push({
        userId: conn.user_id,
        outcome: 'error',
        eventsWritten: 0,
        error: msg,
      })
    }
  }

  const totalEventsWritten = results.reduce((acc, r) => acc + r.eventsWritten, 0)
  const durationMs = Date.now() - startTime

  return NextResponse.json({
    ok: true,
    usersProcessed: connections.length,
    totalEventsWritten,
    durationMs,
    results,
  })
}

export async function GET(req: NextRequest) {
  return POST(req)
}
