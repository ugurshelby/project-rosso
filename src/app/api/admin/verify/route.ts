import { NextRequest, NextResponse } from 'next/server'
import {
  verifyPin,
  signAdminSession,
  checkRateLimit,
  recordFailedAttempt,
  clearAttempts,
} from '@/lib/admin/auth'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  // Auth: admin rolü var mı?
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const role = (user?.app_metadata as Record<string, unknown> | undefined)?.role
  if (!user || role !== 'admin') {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  }

  // Rate limit
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? '0.0.0.0'
  const rl = checkRateLimit(ip)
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
  const body = await request.json() as { pin?: string }
  if (!verifyPin(body.pin ?? '')) {
    recordFailedAttempt(ip)
    return NextResponse.json({ error: 'invalid_pin' }, { status: 401 })
  }

  // Başarılı — cookie set
  clearAttempts(ip)
  const token = await signAdminSession()
  const response = NextResponse.json({ ok: true })
  response.cookies.set('admin_session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 8 * 60 * 60,
    path: '/',
  })
  return response
}
