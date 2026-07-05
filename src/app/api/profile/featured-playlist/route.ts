import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

/**
 * Profilde sabitlenecek playlist seçimi. `user_metadata.featured_playlist_id`
 * içinde tutulur (avatar_url ile aynı desen) — ayrı profiles tablosu gerekmez.
 */

export async function DELETE() {
  await requireAuth()
  const supabase = await createClient()

  const { error } = await supabase.auth.updateUser({
    data: { featured_playlist_id: null },
  })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}

export async function POST(req: NextRequest) {
  const user = await requireAuth()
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

  return NextResponse.json({ ok: true })
}
