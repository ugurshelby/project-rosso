import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

const MAX_SIZE = 2 * 1024 * 1024 // 2 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

export async function DELETE() {
  const user = await requireAuth()
  const supabase = await createClient()

  // Tüm uzantıları dene (upsert yüzünden sadece biri var).
  // 'jpeg' dahil olmalı: yükleme file.type'tan ('image/jpeg') uzantı türettiği
  // için JPEG avatarlar '.jpeg' adıyla kaydedilir — 'jpg' listede yoksa silinemez.
  const exts = ['jpeg', 'jpg', 'png', 'webp', 'gif']
  for (const ext of exts) {
    await supabase.storage.from('avatars').remove([`avatars/${user.id}.${ext}`])
  }

  const { error } = await supabase.auth.updateUser({ data: { avatar_url: null } })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}

export async function POST(req: NextRequest) {
  const user = await requireAuth()
  const supabase = await createClient()

  const formData = await req.formData()
  const file = formData.get('avatar')

  if (!file || typeof file === 'string') {
    return NextResponse.json({ error: 'Dosya bulunamadı' }, { status: 400 })
  }

  if (!ALLOWED_TYPES.includes(file.type)) {
    return NextResponse.json(
      { error: 'Yalnızca JPEG, PNG, WebP veya GIF yüklenebilir' },
      { status: 400 }
    )
  }

  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: 'Dosya 2 MB sınırını aşıyor' }, { status: 400 })
  }

  const ext = file.type.split('/')[1] ?? 'jpg'
  const path = `avatars/${user.id}.${ext}`
  const arrayBuffer = await file.arrayBuffer()

  // Upload to Supabase Storage (bucket: avatars, public)
  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(path, arrayBuffer, {
      contentType: file.type,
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
