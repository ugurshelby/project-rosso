import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminSession } from '@rosso/shared-admin-auth'

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const WORKER_URL = process.env.WORKER_URL ?? process.env.YT_WORKER_URL ?? 'http://localhost:8000'

async function guard(request: NextRequest): Promise<boolean> {
  const token = request.cookies.get('admin_session')?.value ?? ''
  return Boolean(token) && (await verifyAdminSession(token))
}

function workerSecretHeaders(): Record<string, string> {
  const secret = process.env.WORKER_SHARED_SECRET
  return secret ? { 'x-worker-secret': secret } : {}
}

/**
 * FAZ B (2026-07-25, bug raporu): Admin, kullanıcının platform bağlantılarını
 * manuel senkronize edebilsin (re-sync tetikleme). Worker'ın /internal/refresh
 * ucunu çağırır (ana app'in triggerUserRefresh deseniyle aynı).
 *
 * Body: { kind?: 'recently_played' | 'playlists' | 'both' }
 * ⚠ WORKER_URL canlıda tanımlı değilse (Efendim'in bekleyen işi) worker'a
 * ulaşılamaz — endpoint yine de güvenli döner (worker down = cron yedekte).
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await guard(request))) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }
  const { id } = await params
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: 'invalid_id' }, { status: 400 })
  }

  let kind: 'recently_played' | 'playlists' | 'both' = 'both'
  try {
    const body = (await request.json()) as { kind?: unknown }
    if (body?.kind === 'recently_played' || body?.kind === 'playlists') {
      kind = body.kind
    }
  } catch {
    // Gövde opsiyonel.
  }

  try {
    const res = await fetch(`${WORKER_URL}/internal/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...workerSecretHeaders() },
      body: JSON.stringify({ user_id: id, kind }),
      signal: AbortSignal.timeout(8_000),
    })
    if (!res.ok) {
      return NextResponse.json(
        { error: 'worker_error', message: `Worker returned ${res.status}.` },
        { status: 502 },
      )
    }
    return NextResponse.json({ ok: true, kind })
  } catch {
    return NextResponse.json(
      { error: 'worker_unreachable', message: 'Could not reach the worker (WORKER_URL?).' },
      { status: 502 },
    )
  }
}
