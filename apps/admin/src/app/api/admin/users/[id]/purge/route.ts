import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminSession } from '@rosso/shared-admin-auth'
import { createServiceClient } from '@/lib/supabase/server'

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const BUCKET = 'profile-photos'
const PURGE_AFTER_DAYS = 30

/**
 * KALICI SİLME — geri dönüşü yok. auth.users CASCADE ile tüm bağlı satırlar gider.
 *
 * Üç kapı (Aşama D / D1):
 *   1. Kullanıcı önce soft-delete edilmiş olmalı,
 *   2. Üstünden PURGE_AFTER_DAYS geçmiş olmalı,
 *   3. Gövdede kullanıcının e-postası birebir yazılmış olmalı.
 *
 * Body: { confirm_email: string }
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const token = request.cookies.get('admin_session')?.value ?? ''
  if (!token || !(await verifyAdminSession(token))) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const { id } = await params
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: 'invalid_id' }, { status: 400 })
  }

  let confirmEmail = ''
  try {
    const body = (await request.json()) as { confirm_email?: unknown }
    if (typeof body?.confirm_email === 'string') confirmEmail = body.confirm_email.trim()
  } catch {
    return NextResponse.json({ error: 'invalid_body' }, { status: 400 })
  }

  const client = await createServiceClient()

  // Kapı 1 + 2: soft-delete edilmiş mi, süresi dolmuş mu?
  const { data: profile } = await client
    .from('social_profiles')
    .select('deleted_at')
    .eq('user_id', id)
    .maybeSingle()

  if (!profile) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 })
  }
  if (!profile.deleted_at) {
    return NextResponse.json(
      { error: 'not_soft_deleted', message: 'Önce kullanıcıyı silinmiş olarak işaretleyin.' },
      { status: 409 },
    )
  }

  const elapsedDays =
    (Date.now() - new Date(profile.deleted_at).getTime()) / 86_400_000
  if (elapsedDays < PURGE_AFTER_DAYS) {
    return NextResponse.json(
      {
        error: 'too_early',
        message: `Kalıcı silme için ${Math.ceil(PURGE_AFTER_DAYS - elapsedDays)} gün daha beklenmeli.`,
      },
      { status: 409 },
    )
  }

  // Kapı 3: e-posta birebir eşleşmeli.
  const { data: userData } = await client.auth.admin.getUserById(id)
  const actualEmail = userData?.user?.email ?? ''
  if (!actualEmail || confirmEmail.toLowerCase() !== actualEmail.toLowerCase()) {
    return NextResponse.json(
      { error: 'confirm_mismatch', message: 'Yazılan e-posta kullanıcının e-postasıyla eşleşmiyor.' },
      { status: 400 },
    )
  }

  // Üç kapı da geçildi — yetim dosyaları temizle, sonra CASCADE.
  const { data: files } = await client.storage.from(BUCKET).list(id)
  if (files?.length) {
    await client.storage.from(BUCKET).remove(files.map((f) => `${id}/${f.name}`))
  }

  const { error } = await client.auth.admin.deleteUser(id)
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true, purged: true })
}
