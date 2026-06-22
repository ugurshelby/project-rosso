import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { validateJsonBody } from '@/lib/security/validate'
import { systemLog } from '@/lib/observability/logger'

/**
 * GDPR/KVKK hesap silme (Faz 8.4).
 *
 * Akış:
 *  1. Oturum doğrula.
 *  2. Şifre ile yeniden kimlik doğrula (re-auth) — yanlış şifrede 403.
 *  3. Storage'daki kullanıcı dosyalarını sil ({userId}/...).
 *  4. `auth.users` kaydını service role ile sil → tüm tablolar
 *     ON DELETE CASCADE ile temizlenir (play_events, playlists, connections,
 *     migration_jobs, auto_playlist_rules, user_preferences, export_jobs).
 *
 * `ip_addr` hiçbir adımda saklanmaz/log'lanmaz.
 */
const BodySchema = z.object({
  password: z.string().min(1).max(200),
  confirm: z.literal('HESABIMI SİL'),
})

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user || !user.email) {
    return NextResponse.json({ error: 'Giriş yapmalısın.' }, { status: 401 })
  }

  const validation = await validateJsonBody(request, BodySchema)
  if (!validation.ok) return validation.response

  // Re-auth: şifreyi doğrula.
  const { error: reauthError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: validation.data.password,
  })
  if (reauthError) {
    return NextResponse.json({ error: 'Şifre hatalı.' }, { status: 403 })
  }

  const service = await createServiceClient()

  // 1. Storage temizliği — kullanıcının export ZIP'leri.
  try {
    const { data: files } = await service.storage
      .from('spotify-exports')
      .list(user.id)
    if (files && files.length > 0) {
      await service.storage
        .from('spotify-exports')
        .remove(files.map((f) => `${user.id}/${f.name}`))
    }
  } catch {
    // Storage temizliği başarısız olsa bile DB silmeye devam et — log'la.
    void systemLog({
      userId: user.id,
      operation: 'account_delete_storage',
      severity: 'warn',
      errorCode: 'STORAGE_CLEANUP_FAILED',
    })
  }

  // 2. auth.users sil → CASCADE ile tüm kullanıcı verisi temizlenir.
  const { error: deleteError } = await service.auth.admin.deleteUser(user.id)
  if (deleteError) {
    void systemLog({
      userId: user.id,
      operation: 'account_delete',
      severity: 'critical',
      errorCode: 'AUTH_USER_DELETE_FAILED',
      errorMessage: deleteError.message,
    })
    return NextResponse.json(
      { error: 'Hesap silinemedi, tekrar dene.' },
      { status: 500 },
    )
  }

  await supabase.auth.signOut().catch(() => {})

  void systemLog({
    userId: user.id,
    operation: 'account_delete',
    severity: 'info',
  })

  return NextResponse.json({ deleted: true })
}
