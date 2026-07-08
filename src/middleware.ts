import { NextResponse, type NextRequest } from 'next/server'

/**
 * Hafif middleware: yalnız istek yolunu `x-pathname` başlığına yazar.
 * Oturum/refresh mantığı YOK (o iş Server Component + Supabase SSR'de).
 * Amaç: layout gibi Server Component'lerin, hangi yolda olduklarını bilmesi
 * (ör. onboarding kapısı — `/onboarding`'i muaf tutmak için).
 */
export function middleware(request: NextRequest) {
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-pathname', request.nextUrl.pathname)
  return NextResponse.next({ request: { headers: requestHeaders } })
}

export const config = {
  // Statik varlıklar ve API dışındaki tüm yolları kapsa.
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\.[\\w]+$).*)'],
}
