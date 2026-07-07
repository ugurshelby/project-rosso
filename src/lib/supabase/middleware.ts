import { createServerClient } from '@supabase/ssr'
import { jwtVerify } from 'jose'
import { NextResponse, type NextRequest } from 'next/server'
import type { Database } from '@/types/database'
import { isProtectedPath } from '@/lib/auth/route-access'

const isProd = process.env.NODE_ENV === 'production'

/**
 * Per-request Content-Security-Policy. script-src artık 'unsafe-inline' yerine
 * nonce kullanır (asıl XSS koruması). style-src 'unsafe-inline' KALIR —
 * styled-components + Tailwind runtime inline stil üretir ve nonce'layamaz;
 * stil-inject riski script'e kıyasla düşüktür. Dinamik olduğu için next.config
 * değil burada set edilir.
 */
function buildCsp(nonce: string): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'${isProd ? '' : " 'unsafe-eval'"}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join('; ')
}

function _adminSecret(): Uint8Array {
  const s = process.env.ADMIN_SESSION_SECRET
  if (!s || s.length < 32) {
    // Eksik/kısa secret: doğrulama her zaman false döner (aşağıdaki try/catch yakalar)
    return new Uint8Array(0)
  }
  return new TextEncoder().encode(s)
}

async function _isValidAdminSession(token: string): Promise<boolean> {
  if (!token) return false
  try {
    await jwtVerify(token, _adminSecret())
    return true
  } catch {
    return false
  }
}

// Her request'te session token'ını yeniler
// Auth korumalı sayfaları yönetir
// nonce: middleware'de üretilen per-request CSP nonce'u
export async function updateSession(request: NextRequest, nonce = '') {
  const csp = buildCsp(nonce)

  // Nonce'u request header'ına enjekte et → Next.js App Router bunu okuyup
  // kendi inline (hydration) script'lerine otomatik uygular.
  const requestHeaders = new Headers(request.headers)
  if (nonce) {
    requestHeaders.set('x-nonce', nonce)
    requestHeaders.set('Content-Security-Policy', csp)
  }

  // Redirect dahil dönen her response'a CSP başlığını ekleyen yardımcı.
  const withCsp = (res: NextResponse): NextResponse => {
    if (nonce) res.headers.set('Content-Security-Policy', csp)
    return res
  }

  let supabaseResponse = NextResponse.next({ request: { headers: requestHeaders } })

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({ request: { headers: requestHeaders } })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Session'ı yenile
  const { data: { user } } = await supabase.auth.getUser()

  // ── Admin kapısı ─────────────────────────────────────────────────────────────
  const pathname = request.nextUrl.pathname
  const isAdminPath = pathname.startsWith('/admin') || pathname.startsWith('/api/admin')
  const isVerifyPath = pathname === '/admin/verify' || pathname.startsWith('/api/admin/verify')

  if (isAdminPath) {
    // Adım 1: Oturum var mı?
    if (!user) {
      const url = request.nextUrl.clone()
      url.pathname = '/login'
      url.searchParams.set('next', pathname)
      return withCsp(NextResponse.redirect(url))
    }
    // Adım 2: Admin rolü var mı?
    const role = (user.app_metadata as Record<string, unknown>)?.role
    if (role !== 'admin') {
      const url = request.nextUrl.clone()
      url.pathname = '/dashboard'
      return withCsp(NextResponse.redirect(url))
    }
    // Adım 3: PIN cookie geçerli mi? (verify path'i hariç)
    if (!isVerifyPath) {
      const sessionToken = request.cookies.get('admin_session')?.value ?? ''
      const valid = await _isValidAdminSession(sessionToken)
      if (!valid) {
        const url = request.nextUrl.clone()
        url.pathname = '/admin/verify'
        return withCsp(NextResponse.redirect(url))
      }
    }
  }
  // ─────────────────────────────────────────────────────────────────────────────

  // Auth gerektiren sayfalar — login değilse yönlendir (tek kaynak: route-access)
  if (isProtectedPath(request.nextUrl.pathname) && !user) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('next', request.nextUrl.pathname)
    return withCsp(NextResponse.redirect(url))
  }

  // Login/register sayfalarına giden auth kullanıcıyı dashboard'a yönlendir
  const AUTH_ONLY_PATHS = ['/login', '/register']
  if (user && AUTH_ONLY_PATHS.includes(request.nextUrl.pathname)) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return withCsp(NextResponse.redirect(url))
  }

  return withCsp(supabaseResponse)
}
