import { type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export async function middleware(request: NextRequest) {
  // Per-request CSP nonce — inline <script>'lere 'unsafe-inline' yerine nonce
  // izni verilir (XSS savunması). Web Crypto (Edge runtime uyumlu).
  const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))))
  return await updateSession(request, nonce)
}

export const config = {
  matcher: [
    // Statik dosyalar ve _next hariç her şeyi eşleştir
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
