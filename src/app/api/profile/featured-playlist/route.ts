import { NextRequest, NextResponse } from 'next/server'
import { apiAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

/**
 * Profilde sabitlenecek playlist seçimi.
 *
 * İKİ yere birden yazılır ve bu bilinçlidir:
 *   1. `user_metadata.featured_playlist_id` — kullanıcının KENDİ görünümü
 *      (avatar_url ile aynı desen, `getFeaturedPlaylist` buradan okur).
 *   2. `social_profiles.featured_playlist_id` — ZİYARETÇİ görünümü.
 *      `social_profiles_public` view'ı bu sütunu okur; başkasının auth
 *      metadata'sı okunamaz, o yüzden aynasız kalırsa profil boş görünür.
 *
 * 🔴 2026-07-21: Uzun süredir yalnız (1) yazılıyordu → sabitlenen playlist'i
 * SAHİBİNDEN BAŞKA KİMSE GÖREMİYORDU. 0059 sütunu eklerken amacını yazmış
 * ("tam-ayna: başkası da görebilsin") ama ayna hiç bağlanmamıştı. Hata
 * vermediği için sessizdi. Yeni bir yazım yolu eklenirse İKİSİ de güncellenmeli.
 */

export async function DELETE() {
  const oturum = await apiAuth()
  if (!oturum.ok) return oturum.response
  const user = oturum.user
  const supabase = await createClient()

  const { error } = await supabase.auth.updateUser({
    data: { featured_playlist_id: null },
  })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Ayna da temizlensin — aksi hâlde kullanıcı "kaldırdım" der ama ziyaretçi
  // eski listeyi görmeye devam eder.
  await supabase
    .from('social_profiles')
    .update({ featured_playlist_id: null })
    .eq('user_id', user.id)

  return NextResponse.json({ ok: true })
}

export async function POST(req: NextRequest) {
  const oturum = await apiAuth()
  if (!oturum.ok) return oturum.response
  const user = oturum.user
  const supabase = await createClient()

  const body = (await req.json().catch(() => null)) as { playlistId?: string } | null
  const playlistId = body?.playlistId
  if (!playlistId || typeof playlistId !== 'string') {
    return NextResponse.json({ error: 'playlistId gerekli' }, { status: 400 })
  }

  // Playlist'in gerçekten bu kullanıcıya ait olduğunu doğrula (RLS zaten
  // korur, ama net bir 404 dönmek için açıkça kontrol ediyoruz).
  const { data: playlist } = await supabase
    .from('playlists')
    .select('id')
    .eq('id', playlistId)
    .eq('user_id', user.id)
    .maybeSingle()

  if (!playlist) {
    return NextResponse.json({ error: 'Playlist bulunamadı' }, { status: 404 })
  }

  const { error } = await supabase.auth.updateUser({
    data: { featured_playlist_id: playlistId },
  })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Ziyaretçi görünümü aynası. Sahiplik yukarıda zaten doğrulandı, yani
  // buraya yalnız kullanıcının kendi listesi yazılabilir.
  await supabase
    .from('social_profiles')
    .update({ featured_playlist_id: playlistId })
    .eq('user_id', user.id)

  return NextResponse.json({ ok: true })
}
