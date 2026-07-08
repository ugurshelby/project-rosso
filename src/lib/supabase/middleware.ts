import { createServerClient } from '@supabase/ssr'
import { jwtVerify } from 'jose'
import { NextResponse, type NextRequest } from 'next/server'
import type { Database } from '@/types/database'
import { isProtectedPath } from '@/lib/auth/route-access'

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
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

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
          supabaseResponse = NextResponse.next({ request })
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
      return NextResponse.redirect(url)
    }
    // Adım 2: Admin rolü var mı?
    const role = (user.app_metadata as Record<string, unknown>)?.role
    if (role !== 'admin') {
      const url = request.nextUrl.clone()
      url.pathname = '/dashboard'
      return NextResponse.redirect(url)
    }
    // Adım 3: PIN cookie geçerli mi? (verify path'i hariç)
    if (!isVerifyPath) {
      const sessionToken = request.cookies.get('admin_session')?.value ?? ''
      const valid = await _isValidAdminSession(sessionToken)
      if (!valid) {
        const url = request.nextUrl.clone()
        url.pathname = '/admin/verify'
        return NextResponse.redirect(url)
      }
    }
  }
  // ─────────────────────────────────────────────────────────────────────────────

  // Auth gerektiren sayfalar — login değilse yönlendir (tek kaynak: route-access)
  if (isProtectedPath(request.nextUrl.pathname) && !user) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('next', request.nextUrl.pathname)
    return NextResponse.redirect(url)
  }

  // Login/register sayfalarına giden auth kullanıcıyı dashboard'a yönlendir
  const AUTH_ONLY_PATHS = ['/login', '/register']
  if (user && AUTH_ONLY_PATHS.includes(request.nextUrl.pathname)) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}
