import { NextRequest, NextResponse } from 'next/server'
import {
  verifyPin,
  signAdminSession,
  checkRateLimit,
  recordFailedAttempt,
  clearAttempts,
} from '@rosso/shared-admin-auth'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  // Auth: admin rolü var mı? (Katman 1 — middleware'de de kontrol edilir, burada tekrar doğrulanır)
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const role = (user?.app_metadata as Record<string, unknown> | undefined)?.role
  if (!user || role !== 'admin') {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  }

  // Rate limit — user.id ile key'le; X-Forwarded-For sahte yazılabilir
  const rl = checkRateLimit(user.id)
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'too_many_attempts' },
      {
        status: 429,
        headers: { 'Retry-After': String(Math.ceil((rl.retryAfterMs ?? 0) / 1000)) },
      }
    )
  }

  // PIN doğrula
  const body = await request.json().catch(() => ({})) as { pin?: string }
  if (!verifyPin(body.pin ?? '')) {
    recordFailedAttempt(user.id)
    return NextResponse.json({ error: 'invalid_pin' }, { status: 401 })
  }

  // Başarılı — cookie set
  clearAttempts(user.id)
  try {
    const token = await signAdminSession()
    const response = NextResponse.json({ ok: true })
    response.cookies.set('admin_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      // 'lax' — PIN doğrulama sonrası /admin'e top-level yönlendirmede cookie taşınsın.
      sameSite: 'lax',
      maxAge: 8 * 60 * 60,
      path: '/',
    })
    return response
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Session signing failed'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
