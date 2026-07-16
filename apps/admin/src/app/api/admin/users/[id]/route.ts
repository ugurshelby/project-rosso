import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminSession } from '@rosso/shared-admin-auth'
import { createServiceClient } from '@/lib/supabase/server'

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const BUCKET = 'profile-photos'

/** Soft-delete sonrası kalıcı silmeye izin verilene kadar geçmesi gereken süre. */
const PURGE_AFTER_DAYS = 30

async function guard(request: NextRequest): Promise<boolean> {
  const token = request.cookies.get('admin_session')?.value ?? ''
  return Boolean(token) && (await verifyAdminSession(token))
}

/** Keşfedilebilirlik aç/kapa. Body: { is_discoverable: boolean } */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await guard(request))) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }
  const { id } = await params
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: 'invalid_id' }, { status: 400 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'invalid_body' }, { status: 400 })
  }
  const isDiscoverable = (body as { is_discoverable?: unknown })?.is_discoverable
  if (typeof isDiscoverable !== 'boolean') {
    return NextResponse.json({ error: 'invalid_body' }, { status: 400 })
  }

  const client = await createServiceClient()

  // Silinmiş kullanıcı keşfe geri açılamaz (DB trigger'ı da zorlar; burada
  // anlaşılır hata döndürmek için önden bakıyoruz).
  const { data: current } = await client
    .from('social_profiles')
    .select('deleted_at')
    .eq('user_id', id)
    .maybeSingle()

  if (current?.deleted_at) {
    return NextResponse.json({ error: 'user_deleted' }, { status: 409 })
  }

  const { error } = await client
    .from('social_profiles')
    .update({ is_discoverable: isDiscoverable, updated_at: new Date().toISOString() })
    .eq('user_id', id)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ ok: true, is_discoverable: isDiscoverable })
}

/**
 * Kullanıcıyı SİLİNMİŞ olarak işaretle (soft-delete) — veri durur, geri alınabilir.
 * Body (opsiyonel): { reason?: string }
 *
 * Kalıcı silme bu uçta DEĞİL: `POST .../purge` + e-posta onayı gerekir.
 * Gerekçe: bu panelde tek tıkla geri dönüşsüz veri kaybı yaşanmasın (Aşama D / D1).
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await guard(request))) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }
  const { id } = await params
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: 'invalid_id' }, { status: 400 })
  }

  let reason: string | null = null
  try {
    const body = (await request.json()) as { reason?: unknown }
    if (typeof body?.reason === 'string' && body.reason.trim()) {
      reason = body.reason.trim().slice(0, 500)
    }
  } catch {
    // Gövde opsiyonel.
  }

  const client = await createServiceClient()

  const { data: profile } = await client
    .from('social_profiles')
    .select('deleted_at')
    .eq('user_id', id)
    .maybeSingle()

  if (!profile) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 })
  }
  if (profile.deleted_at) {
    return NextResponse.json({ error: 'already_deleted' }, { status: 409 })
  }

  // admin_session JWT'si kimlik taşımıyor (sub: 'admin' sabit) ve sistemde tek
  // admin var. Çok admin olursa buraya gerçek kimlik gelmeli.
  const adminEmail = 'admin'

  // is_discoverable'ı ayrıca false yapmıyoruz — DB trigger'ı zorluyor.
  const { error } = await client
    .from('social_profiles')
    .update({
      deleted_at: new Date().toISOString(),
      deleted_by: adminEmail,
      deleted_reason: reason,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', id)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true, soft_deleted: true, purge_after_days: PURGE_AFTER_DAYS })
}

/** Soft-delete'i geri al. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await guard(request))) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }
  const { id } = await params
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: 'invalid_id' }, { status: 400 })
  }

  const client = await createServiceClient()

  const { data: profile } = await client
    .from('social_profiles')
    .select('deleted_at')
    .eq('user_id', id)
    .maybeSingle()

  if (!profile) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 })
  }
  if (!profile.deleted_at) {
    return NextResponse.json({ error: 'not_deleted' }, { status: 409 })
  }

  // Geri alınan kullanıcı keşfe otomatik AÇILMAZ; admin bilinçli olarak açar.
  const { error } = await client
    .from('social_profiles')
    .update({
      deleted_at: null,
      deleted_by: null,
      deleted_reason: null,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', id)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ ok: true, restored: true })
}
