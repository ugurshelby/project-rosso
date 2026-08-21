import { NextRequest, NextResponse } from 'next/server'
import { apiAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { validateAvatar, AVATAR_ALL_EXTS } from '@/lib/profile/image-validate'

/** Kullanıcının olası tüm avatar dosyalarını (her uzantı) Storage'dan siler. */
async function removeAllAvatarFiles(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
): Promise<void> {
  await supabase.storage
    .from('avatars')
    .remove(AVATAR_ALL_EXTS.map((ext) => `avatars/${userId}.${ext}`))
}

export async function DELETE() {
  const oturum = await apiAuth()
  if (!oturum.ok) return oturum.response
  const user = oturum.user
  const supabase = await createClient()

  await removeAllAvatarFiles(supabase, user.id)

  const { error } = await supabase.auth.updateUser({ data: { avatar_url: null } })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}

export async function POST(req: NextRequest) {
  const oturum = await apiAuth()
  if (!oturum.ok) return oturum.response
  const user = oturum.user
  const supabase = await createClient()

  const formData = await req.formData()
  const file = formData.get('avatar')

  if (!file || typeof file === 'string') {
    return NextResponse.json({ error: 'Dosya bulunamadı' }, { status: 400 })
  }

  const arrayBuffer = await file.arrayBuffer()
  const bytes = new Uint8Array(arrayBuffer)

  // Boyut + gerçek içerik (magic-byte) doğrulaması — tarayıcı MIME'ına güvenilmez.
  const check = validateAvatar(file.type, bytes.byteLength, bytes.subarray(0, 12))
  if (!check.ok) {
    return NextResponse.json({ error: check.error }, { status: check.status })
  }

  // Format değişince eski uzantılı dosya kalmasın (ör. png → jpg): önce hepsini temizle.
  await removeAllAvatarFiles(supabase, user.id)

  const path = `avatars/${user.id}.${check.ext}`

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(path, arrayBuffer, {
      contentType: check.contentType,
      upsert: true,
    })

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 500 })
  }

  const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(path)
  const avatarUrl = `${urlData.publicUrl}?t=${Date.now()}`

  // Save to user metadata
  const { error: updateError } = await supabase.auth.updateUser({
    data: { avatar_url: avatarUrl },
  })

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 })
  }

  return NextResponse.json({ avatarUrl })
}
