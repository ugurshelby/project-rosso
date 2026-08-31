import { NextResponse, type NextRequest } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { isOwner } from '@/lib/auth/owner'
import { safeNextPath } from '@/lib/auth/validation'

/**
 * Email doğrulama / magic link / OAuth callback handler.
 * Supabase'in döndürdüğü `code`'u session'a çevirir.
 *
 * Kişisel Rosso: sahip olmayan oturum düşer. Yeni oluşan yabancı hesap
 * (son 60 sn) kalıcı silinir — kayıt kapısı OAuth ile de delinmesin.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = safeNextPath(searchParams.get('next'))

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=missing_code`)
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.exchangeCodeForSession(code)

  if (error) {
    return NextResponse.redirect(`${origin}/login?error=auth_failed`)
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user && !isOwner(user)) {
    const created = Date.parse(user.created_at)
    const fresh = Number.isFinite(created) && Date.now() - created < 60_000
    if (fresh) {
      const service = await createServiceClient()
      await service.auth.admin.deleteUser(user.id).catch(() => {})
    }
    await supabase.auth.signOut().catch(() => {})
    return NextResponse.redirect(`${origin}/login?error=private`)
  }

  return NextResponse.redirect(`${origin}${next}`)
}
