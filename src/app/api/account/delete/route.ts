import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { validateJsonBody } from '@/lib/security/validate'
import { systemLog } from '@/lib/observability/logger'

/**
 * GDPR/KVKK hesap silme (Faz 8.4 → KATMAN 1 soft-delete, 2026-07-25).
 *
 * ⚠ ESKİDEN: `auth.admin.deleteUser` ile ANINDA KALICI silme — "yanlışlıkla
 * sildim" kurtarılamıyordu, KVKK'nın "silme geri alınabilir" kriterine aykırıydı.
 * Admin panelinde soft-delete altyapısı (migration 0100: social_profiles.deleted_at
 * + 30 gün grace + purge) zaten vardı; kullanıcının kendi silme akışı da artık
 * onu kullanır.
 *
 * Yeni akış:
 *  1. Oturum doğrula.
 *  2. Şifre ile re-auth — yanlış şifrede 403.
 *  3. `social_profiles.deleted_at` işaretle (soft-delete) → keşiften düşer, veri
 *     30 gün durur, login'de kurtarma guard'ı geri alabilir.
 *  4. Çıkış yap. KALICI silme + Storage temizliği purge cron'unda (30 gün sonra).
 *
 * `ip_addr` hiçbir adımda saklanmaz/log'lanmaz.
 */
const PURGE_AFTER_DAYS = 30
const BodySchema = z.object({
  password: z.string().min(1).max(200),
  confirm: z.literal('DELETE MY ACCOUNT'),
})

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user || !user.email) {
    return NextResponse.json({ error: 'You need to sign in.' }, { status: 401 })
  }

  const validation = await validateJsonBody(request, BodySchema)
  if (!validation.ok) return validation.response

  // Re-auth: şifreyi doğrula.
  const { error: reauthError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: validation.data.password,
  })
  if (reauthError) {
    return NextResponse.json({ error: 'Wrong password.' }, { status: 403 })
  }

  const service = await createServiceClient()

  // Soft-delete: social_profiles.deleted_at işaretle (admin akışıyla aynı desen,
  // migration 0100). Storage + auth.users KALICI silme purge cron'unda (30 gün).
  const { data: profile } = await service
    .from('social_profiles')
    .select('deleted_at')
    .eq('user_id', user.id)
    .maybeSingle()

  if (profile?.deleted_at) {
    // Zaten işaretli — idempotent, yine de çıkış yap.
    await supabase.auth.signOut().catch(() => {})
    return NextResponse.json({ deleted: true, soft_deleted: true, purge_after_days: PURGE_AFTER_DAYS })
  }

  const { error: softError } = await service
    .from('social_profiles')
    .update({
      deleted_at: new Date().toISOString(),
      deleted_by: 'self',
      deleted_reason: 'user_requested',
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', user.id)

  if (softError) {
    void systemLog({
      userId: user.id,
      operation: 'account_delete',
      severity: 'critical',
      errorCode: 'SOFT_DELETE_FAILED',
      errorMessage: softError.message,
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

  return NextResponse.json({ deleted: true, soft_deleted: true, purge_after_days: PURGE_AFTER_DAYS })
}
