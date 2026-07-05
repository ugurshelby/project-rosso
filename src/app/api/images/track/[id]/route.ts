import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { ensureValidToken } from '@/lib/services/token-refresh'

/**
 * Track albüm kapağı — runtime proxy (Fable 5 görsel testi 2026-07-05).
 *
 * ToS-uyumlu: görsel URL'si DB'ye KAYDEDİLMEZ. İstek anında Spotify
 * /tracks/{id}'den `album.images` çekilir, URL döndürülür. Spotify görsel
 * URL'leri kısa ömürlü olduğundan istemci de kısa cache'ler (Cache-Control).
 *
 * NOT: Bu bir keşif/test endpoint'i. Çalışırsa batch sürüme (çoklu id) genişler.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireAuth()
  const { id: trackId } = await params

  const supabase = await createClient()
  const { data: track } = await supabase
    .from('tracks')
    .select('spotify_id')
    .eq('id', trackId)
    .single()

  if (!track?.spotify_id) {
    return NextResponse.json({ error: 'Track veya spotify_id bulunamadı' }, { status: 404 })
  }

  const token = await ensureValidToken(user.id, 'spotify')
  if (!token) {
    return NextResponse.json({ error: 'Spotify bağlı değil' }, { status: 400 })
  }

  const res = await fetch(`https://api.spotify.com/v1/tracks/${track.spotify_id}`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!res.ok) {
    return NextResponse.json({ error: `Spotify HTTP ${res.status}` }, { status: 502 })
  }

  const data = (await res.json()) as {
    album?: { images?: Array<{ url: string; width: number; height: number }> }
  }
  const images = data.album?.images ?? []

  if (images.length === 0) {
    return NextResponse.json({ error: 'Görsel yok' }, { status: 404 })
  }

  return NextResponse.json(
    { images },
    {
      // Spotify görsel URL'leri kısa ömürlü — istemci kısa süre cache'lesin.
      headers: { 'Cache-Control': 'private, max-age=3600' },
    },
  )
}
