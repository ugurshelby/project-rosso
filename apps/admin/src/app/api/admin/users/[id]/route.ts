import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminSession } from '@rosso/shared-admin-auth'
import { createServiceClient } from '@/lib/supabase/server'

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const BUCKET = 'profile-photos'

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
 * Kullanıcıyı tamamen sil (auth.users CASCADE → tüm bağlı satırlar).
 * Bucket'taki fotoğrafları da temizler. Test profili temizliği için.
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

  const client = await createServiceClient()

  // Bucket'taki fotoları temizle (yetim dosya kalmasın).
  const { data: files } = await client.storage.from(BUCKET).list(id)
  if (files?.length) {
    await client.storage.from(BUCKET).remove(files.map((f) => `${id}/${f.name}`))
  }

  const { error } = await client.auth.admin.deleteUser(id)
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
