import 'server-only'

import { cache } from 'react'
import type { User } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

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
 * Server Component / Route Handler içinde oturumu zorunlu kılar.
 * Oturum yoksa /login'e (isteğe bağlı `next` ile) yönlendirir.
 * Oturum varsa user döner.
 */
export async function requireAuth(next?: string): Promise<User> {
  const user = await getCurrentUser()
  if (!user) {
    const target = next ? `/login?next=${encodeURIComponent(next)}` : '/login'
    redirect(target)
  }
  return user
}
