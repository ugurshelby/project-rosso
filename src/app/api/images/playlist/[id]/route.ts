import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { ensureValidToken } from '@/lib/services/token-refresh'

/**
 * Playlist kapağı — runtime proxy (Fable 5 görsel sistemi 2026-07-05).
 *
 * ToS-uyumlu: URL DB'ye kaydedilmez. Playlist'in Spotify platform_id'sinden
 * `/playlists/{id}/images` çekilir. Yalnızca Spotify playlist'leri desteklenir;
 * diğer platformlar (şimdilik) 404 → client fallback gösterir.
 * Sahiplik: playlist RLS ile user'a kısıtlı (createClient user-scoped).
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireAuth()
  const { id: playlistId } = await params

  const supabase = await createClient()
  const { data: playlist } = await supabase
    .from('playlists')
    .select('platform, platform_id')
    .eq('id', playlistId)
    .single()

  if (!playlist?.platform_id || playlist.platform !== 'spotify') {
    return NextResponse.json({ error: 'Spotify playlist değil veya id yok' }, { status: 404 })
  }

  const token = await ensureValidToken(user.id, 'spotify')
  if (!token) {
    return NextResponse.json({ error: 'Spotify bağlı değil' }, { status: 400 })
  }

  // /playlists/{id}/images: sade endpoint, sadece kapak dizisini döner.
  const res = await fetch(
    `https://api.spotify.com/v1/playlists/${playlist.platform_id}/images`,
    { headers: { Authorization: `Bearer ${token}` } },
  )

  if (!res.ok) {
    return NextResponse.json({ error: `Spotify HTTP ${res.status}` }, { status: 502 })
  }

  const images = (await res.json()) as Array<{ url: string; width: number | null; height: number | null }>

  if (!Array.isArray(images) || images.length === 0) {
    return NextResponse.json({ error: 'Görsel yok' }, { status: 404 })
  }

  return NextResponse.json(
    { images },
    { headers: { 'Cache-Control': 'private, max-age=3600' } },
  )
}
