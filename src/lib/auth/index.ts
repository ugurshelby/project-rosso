import 'server-only'

import { cache } from 'react'
import type { User } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { isOwner } from '@/lib/auth/owner'

/**
 * Mevcut oturum kullanıcısını döner, yoksa null.
 * Hata durumunda da null döner — çağıran taraf patlamaz.
 *
 * React cache() sarması (B2.2, 2026-07-18): supabase.auth.getUser() her
 * çağrıda Supabase Auth sunucusuna AĞ isteği atar (~100-300ms). Layout +
 * page + iç yardımcılar aynı istekte 2-3 kez çağırınca her sayfa gezinmesi
 * 1-2 gereksiz Auth gidiş-dönüşü ödüyordu. cache() aynı server-request
 * içinde sonucu tekilleştirir; istekler arası paylaşmaz (güvenlik değişmez).
 */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user ?? null
})

/**
 * **Server Component** içinde oturumu zorunlu kılar.
 * Oturum yoksa /login'e (isteğe bağlı `next` ile) yönlendirir.
 *
 * ⚠ **API rotalarında KULLANMA** — `apiAuth()` var (aşağıda). Buradaki
 * `redirect()` bir HTTP 307 üretir; `fetch()` yapan istemci JSON beklerken
 * HTML login sayfası alır, `res.json()` ayrıştırma hatası verir ve gerçek
 * sebep ("oturum yok") kaybolur. Ölçüldü 2026-08-22: 16 API rotası bu
 * durumdaydı.
 */
export async function requireAuth(next?: string): Promise<User> {
  const user = await getCurrentUser()
  if (!user) {
    const target = next ? `/login?next=${encodeURIComponent(next)}` : '/login'
    redirect(target)
  }
  if (!isOwner(user)) {
    const supabase = await createClient()
    await supabase.auth.signOut().catch(() => {})
    redirect('/login?error=private')
  }
  return user
}

/**
 * **Route Handler** içinde oturumu zorunlu kılar.
 *
 * `requireAuth`tan farkı: yönlendirmez, **401 JSON** döner. API tüketicisi
 * (fetch/mobil istemci) hatayı okuyabilsin diye.
 *
 * Kullanım:
 * ```ts
 * const oturum = await apiAuth()
 * if (!oturum.ok) return oturum.response
 * const user = oturum.user
 * ```
 *
 * Neden `{ok, ...}` birleşimi, neden throw değil: Route Handler'da atılan
 * hata Next tarafından 500'e çevrilir — 401 anlamı kaybolur. Çağıranın
 * yanıtı açıkça döndürmesi hem tip güvenli hem okunur.
 */
export async function apiAuth(): Promise<
  { ok: true; user: User } | { ok: false; response: Response }
> {
  const user = await getCurrentUser()
  if (!user) {
    return {
      ok: false,
      response: Response.json({ error: 'Giriş yapmalısın.' }, { status: 401 }),
    }
  }
  if (!isOwner(user)) {
    return {
      ok: false,
      response: Response.json({ error: 'Bu uygulama kişisel.' }, { status: 403 }),
    }
  }
  return { ok: true, user }
}
