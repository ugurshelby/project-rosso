import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { ensureValidToken } from '@/lib/services/token-refresh'

/**
 * Sanatçı görseli — isim-tabanlı, kota-güvenli köprü (Fable 5 görsel sistemi 2026-07-05).
 *
 * Recap/Taste'te sanatçı ADLA gelir (Spotify id yok). Kota-güvenli çözüm:
 * `/search` KULLANMA (Dev Mode'da 19s 429 riski). Bunun yerine o sanatçının bir
 * şarkısındaki `tracks.spotify_artist_ids[0]`'ı DB'den bul → `/artists/{id}` →
 * images. ToS-uyumlu: URL DB'ye kaydedilmez.
 *
 * Query: ?name=<sanatçı adı>
 */
export async function GET(req: Request) {
  const user = await requireAuth()
  const name = new URL(req.url).searchParams.get('name')?.trim()
  if (!name) {
    return NextResponse.json({ error: 'name gerekli' }, { status: 400 })
  }

  const supabase = await createClient()

  // Köprü: sanatçının adını taşıyan bir track'in spotify_id'si → /tracks/{id} →
  // yanıttaki artists[] içinden ada eşleşen artist.id → /artists/{id} → görsel.
  // (spotify_artist_ids alanı DB'de doldurulmadığı için track üzerinden köprü.)
  const { data: track } = await supabase
    .from('tracks')
    .select('spotify_id')
    .contains('artists', [name])
    .not('spotify_id', 'is', null)
    .limit(1)
    .maybeSingle()

  if (!track?.spotify_id) {
    return NextResponse.json({ error: 'Sanatçı için Spotify track köprüsü bulunamadı' }, { status: 404 })
  }

  const token = await ensureValidToken(user.id, 'spotify')
  if (!token) {
    return NextResponse.json({ error: 'Spotify bağlı değil' }, { status: 400 })
  }

  // Track'ten sanatçı Spotify id'sini çöz.
  const trackRes = await fetch(`https://api.spotify.com/v1/tracks/${track.spotify_id}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!trackRes.ok) {
    return NextResponse.json({ error: `Spotify HTTP ${trackRes.status}` }, { status: 502 })
  }
  const trackData = (await trackRes.json()) as {
    artists?: Array<{ id: string; name: string }>
  }
  const artists = trackData.artists ?? []
  // Ada eşleşeni tercih et; yoksa ilk sanatçı (feat. durumları için).
  const lower = name.toLocaleLowerCase('tr')
  const matched =
    artists.find((a) => a.name.toLocaleLowerCase('tr') === lower) ?? artists[0]
  if (!matched?.id) {
    return NextResponse.json({ error: 'Track yanıtında sanatçı id yok' }, { status: 404 })
  }

  const res = await fetch(`https://api.spotify.com/v1/artists/${matched.id}`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!res.ok) {
    return NextResponse.json({ error: `Spotify HTTP ${res.status}` }, { status: 502 })
  }

  const data = (await res.json()) as {
    images?: Array<{ url: string; width: number; height: number }>
  }
  const images = data.images ?? []

  if (images.length === 0) {
    return NextResponse.json({ error: 'Görsel yok' }, { status: 404 })
  }

  return NextResponse.json(
    { images },
    { headers: { 'Cache-Control': 'private, max-age=3600' } },
  )
}
