import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { verifyAdminSession } from '@rosso/shared-admin-auth/session'
import type { Database } from '@rosso/shared-types'
import {
  ADMIN_CSP_NONCE_HEADER,
  buildAdminCsp,
  generateAdminNonce,
  isAdminNonceEligible,
  resolveAdminCspMode,
} from '@/lib/admin/csp'

/*
 * ⚠ `/api/admin/login-guard` public OLMAK ZORUNDA (2026-08-13):
 * brute-force sayacı, kullanıcı HENÜZ giriş yapmadan çağrılır. Korumalı
 * listede kalsaydı middleware onu `/login`'e yönlendirirdi, istemci 307
 * alırdı ve sayaç hiç çalışmazdı — koruma sessizce ölürdü.
 *
 * Yetki açığı yaratmaz: bu uç yalnız bir sayaç tutar, veri okumaz/yazmaz.
 */
const PUBLIC_PATHS = ['/login', '/api/health', '/api/admin/login-guard']
const PIN_EXEMPT_PATHS = ['/login', '/admin/verify']

export async function middleware(request: NextRequest) {
  /*
   * ── CSP nonce (2026-08-13, FAZ GÜVENLİK) ──────────────────────────────
   * Politika HER çıkış yoluna yazılır. Bu middleware'in beş ayrı dönüşü
   * var (public geçiş · login yönlendirmesi · oturumsuz · rol yok · PIN
   * yok); birinin CSP'siz kalması o yanıtı korumasız bırakırdı.
   *
   * Nonce hem REQUEST hem RESPONSE başlığına gider: Next nonce'u
   * request'ten okuyup script'lere basar, tarayıcı response'takini
   * uygular. Biri eksikse sistem sessizce bozulur — gerekçenin tamamı
   * `src/lib/admin/csp.ts` başlığında.
   */
  const pathname = request.nextUrl.pathname
  const isProd = process.env.NODE_ENV === 'production'
  const cspMode = resolveAdminCspMode(process.env.CSP_NONCE_MODE)
  /*
   * Nonce yalnız bilinen dinamik panel sayfalarına (beyaz liste).
   * Statik olanlar (`/login`, `/admin/verify`) ve tanımsız yollar
   * (404 → statik `/_not-found`) dışarıda kalır; aksi hâlde o sayfalar
   * script'lerini kaybeder ve giriş yüzeyi tamamen ölür.
   */
  const nonce =
    cspMode === 'on' && isAdminNonceEligible(pathname) ? generateAdminNonce() : null
  const csp = buildAdminCsp(nonce, isProd)

  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('content-security-policy', csp)
  if (nonce) requestHeaders.set(ADMIN_CSP_NONCE_HEADER, nonce)

  /** Her çıkışta politikayı yazar — unutulan bir dal kalmasın. */
  const withCsp = (res: NextResponse): NextResponse => {
    res.headers.set('Content-Security-Policy', csp)
    return res
  }

  const nextInit = { request: { headers: requestHeaders } }
  let supabaseResponse = NextResponse.next(nextInit)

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
          supabaseResponse = NextResponse.next(nextInit)
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()

  if (PUBLIC_PATHS.includes(pathname)) {
    // Zaten giriş yapılmışsa login sayfasını atla
    if (user && pathname === '/login') {
      const url = request.nextUrl.clone()
      url.pathname = '/admin'
      return withCsp(NextResponse.redirect(url))
    }
    return withCsp(supabaseResponse)
  }

  // Katman 1 — Supabase oturumu var mı?
  if (!user) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('next', pathname)
    return withCsp(NextResponse.redirect(url))
  }

  // Katman 1 — admin rolü var mı? (app_metadata, kullanıcı kendi değiştiremez)
  const role = (user.app_metadata as Record<string, unknown>)?.role
  if (role !== 'admin') {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('error', 'forbidden')
    return withCsp(NextResponse.redirect(url))
  }

  // Katman 2 — PIN oturumu (verify path'i hariç)
  if (!PIN_EXEMPT_PATHS.includes(pathname) && !pathname.startsWith('/api/admin/verify')) {
    const sessionToken = request.cookies.get('admin_session')?.value ?? ''
    const valid = sessionToken ? await verifyAdminSession(sessionToken) : false
    if (!valid) {
      const url = request.nextUrl.clone()
      url.pathname = '/admin/verify'
      return withCsp(NextResponse.redirect(url))
    }
  }

  return withCsp(supabaseResponse)
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
