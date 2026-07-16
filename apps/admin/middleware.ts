import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { verifyAdminSession } from '@rosso/shared-admin-auth/session'
import type { Database } from '@rosso/shared-types'

const PUBLIC_PATHS = ['/login', '/api/health']
const PIN_EXEMPT_PATHS = ['/login', '/admin/verify']

export async function middleware(request: NextRequest) {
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

  const { data: { user } } = await supabase.auth.getUser()
  const pathname = request.nextUrl.pathname

  if (PUBLIC_PATHS.includes(pathname)) {
    // Zaten giriş yapılmışsa login sayfasını atla
    if (user && pathname === '/login') {
      const url = request.nextUrl.clone()
      url.pathname = '/admin'
      return NextResponse.redirect(url)
    }
    return supabaseResponse
  }

  // Katman 1 — Supabase oturumu var mı?
  if (!user) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('next', pathname)
    return NextResponse.redirect(url)
  }

  // Katman 1 — admin rolü var mı? (app_metadata, kullanıcı kendi değiştiremez)
  const role = (user.app_metadata as Record<string, unknown>)?.role
  if (role !== 'admin') {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('error', 'forbidden')
    return NextResponse.redirect(url)
  }

  // Katman 2 — PIN oturumu (verify path'i hariç)
  if (!PIN_EXEMPT_PATHS.includes(pathname) && !pathname.startsWith('/api/admin/verify')) {
    const sessionToken = request.cookies.get('admin_session')?.value ?? ''
    const valid = sessionToken ? await verifyAdminSession(sessionToken) : false
    if (!valid) {
      const url = request.nextUrl.clone()
      url.pathname = '/admin/verify'
      return NextResponse.redirect(url)
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
