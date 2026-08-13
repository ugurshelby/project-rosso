import { NextResponse, type NextRequest } from 'next/server'
import {
  checkRateLimit,
  recordFailedAttempt,
  clearAttempts,
} from '@rosso/shared-admin-auth'

/**
 * Admin girişi brute-force koruması (2026-08-13, FAZ GÜVENLİK).
 *
 * ─── Ölçülen boşluk ─────────────────────────────────────────────────────
 * Admin `/login` sayfası `supabase.auth.signInWithPassword()` çağrısını
 * **doğrudan tarayıcıdan** yapıyordu. Yani e-posta+şifre denemeleri
 * bizim hiçbir katmanımıza uğramadan Supabase'e gidiyordu:
 *
 *   • Web tarafında iki katman var (middleware IP limiti +
 *     `/api/auth/login-guard` e-posta sayacı)
 *   • Admin tarafında **hiçbiri yoktu**
 *   • PIN katmanı (`/api/admin/verify`) korunuyordu ama o İKİNCİ kapı;
 *     ilk kapı olan parola sınırsız denenebiliyordu
 *
 * Bu ters bir asimetriydi: sistemdeki **en yetkili** yüzey (kullanıcı
 * silme, veri temizleme, resync yetkileri olan panel) en korumasız
 * olandı.
 *
 * ─── Neden ayrı bir uç, doğrudan middleware değil ───────────────────────
 * E-posta bazlı sayaç için istek gövdesi gerekir; Next middleware'inde
 * gövde okumak akışı bozar (web tarafında da aynı sebeple ayrılmıştı).
 * Bu uç, web'deki `login-guard` deseninin admin karşılığı.
 *
 * ⚠ Sayaç in-memory (`shared-admin-auth/pin.ts`) — serverless'te instance
 * başına tutulur. Dağıtık bir saldırganı tek başına durdurmaz ama
 * tek kaynaklı kaba kuvveti keser; PIN katmanı ikinci savunma olarak
 * arkada durur. Kalıcı sayaç gerekirse DB'ye taşınır (ayrı iş).
 */

/** Sayaç anahtarı — e-posta bazlı, IP'den bağımsız. */
function emailKey(email: string): string {
  return `admin-login:${email.toLowerCase().trim()}`
}

interface Body {
  email?: unknown
  action?: unknown
}

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as Body

  const email = typeof body.email === 'string' ? body.email : ''
  const action = body.action === 'success' ? 'success' : 'check'

  // Basit doğrulama — geçersiz gövde sayacı kirletmesin.
  if (!email || email.length > 320 || !email.includes('@')) {
    return NextResponse.json({ error: 'invalid_body' }, { status: 400 })
  }

  const key = emailKey(email)

  if (action === 'success') {
    /*
     * ⚠ Burada oturum DOĞRULANMIYOR ve bu bilinçli bir kabul:
     * "success" çağrısı yalnız sayacı sıfırlar. Saldırgan bunu çağırarak
     * kendi sayacını sıfırlayabilir — ama bu, sayacı hiç olmamasıyla
     * aynı noktaya götürür, daha kötüsüne değil. Buna karşılık gerçek
     * kullanıcının başarılı girişten sonra kilitli kalmamasını garanti
     * eder. Asıl kapı zaten Supabase parola doğrulaması + PIN katmanı.
     */
    clearAttempts(key)
    return NextResponse.json({ ok: true })
  }

  const rl = checkRateLimit(key)
  if (!rl.allowed) {
    const retryAfter = Math.ceil((rl.retryAfterMs ?? 0) / 1000)
    return NextResponse.json(
      { error: 'too_many_attempts', blocked: true },
      { status: 429, headers: { 'Retry-After': String(retryAfter) } }
    )
  }

  // Deneme kaydedilir; başarılı olursa istemci 'success' ile sıfırlar.
  recordFailedAttempt(key)
  return NextResponse.json({ ok: true })
}
