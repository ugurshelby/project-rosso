import 'server-only'

import type { User } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

/**
 * Mevcut oturum kullanıcısını döner, yoksa null.
 * Hata durumunda da null döner — çağıran taraf patlamaz.
 */
export async function getCurrentUser(): Promise<User | null> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user ?? null
}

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
