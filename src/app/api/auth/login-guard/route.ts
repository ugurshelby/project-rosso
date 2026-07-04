import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import {
  checkRateLimit,
  resetRateLimit,
  LOGIN_RATE_LIMIT,
} from '@/lib/security/rate-limit'
import { validateJsonBody } from '@/lib/security/validate'
import { createClient } from '@/lib/supabase/server'

/**
 * Login brute-force koruması (sunucu-taraflı).
 *
 * Login Supabase Auth ile client'ta yapılır; bu route saymayı server-side
 * tutar. Akış:
 *  - `action: 'check'`  → denemeyi kaydet; limit aşıldıysa 429 + Retry-After.
 *  - `action: 'success'`→ başarılı login sonrası sayacı sıfırla.
 *
 * Anahtar email + IP bazlı. `ip_addr` ASLA saklanmaz/log'lanmaz — yalnızca
 * geçici hafıza-içi sayaç anahtarında kullanılır.
 */

const BodySchema = z.object({
  email: z.string().email().max(320),
  action: z.enum(['check', 'success']),
})

function clientIp(request: NextRequest): string {
  const fwd = request.headers.get('x-forwarded-for')
  if (fwd) return fwd.split(',')[0]!.trim()
  return request.headers.get('x-real-ip') ?? 'unknown'
}

export async function POST(request: NextRequest) {
  const validation = await validateJsonBody(request, BodySchema)
  if (!validation.ok) return validation.response

  const { email, action } = validation.data
  const emailKey = `login:email:${email.toLowerCase()}`
  const ipKey = `login:ip:${clientIp(request)}`

  if (action === 'success') {
    // Sayaç sıfırlama yalnızca GERÇEKTEN oturum açmış kullanıcı için yapılır;
    // aksi halde saldırgan her denemeden sonra 'success' çağırıp korumayı sıfırlar.
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (user && user.email?.toLowerCase() === email.toLowerCase()) {
      resetRateLimit(emailKey)
      resetRateLimit(ipKey)
    }
    return NextResponse.json({ ok: true })
  }

  const { limit, windowMs } = LOGIN_RATE_LIMIT
  const byEmail = checkRateLimit(emailKey, limit, windowMs)
  const byIp = checkRateLimit(ipKey, limit * 3, windowMs)

  if (!byEmail.allowed || !byIp.allowed) {
    const resetAt = Math.max(byEmail.resetAt, byIp.resetAt)
    const retryAfter = Math.ceil((resetAt - Date.now()) / 1000)
    return NextResponse.json(
      { error: 'Çok fazla başarısız deneme. Biraz sonra tekrar dene.', blocked: true },
      { status: 429, headers: { 'Retry-After': String(Math.max(1, retryAfter)) } },
    )
  }

  return NextResponse.json({ ok: true, remaining: byEmail.remaining })
}
