import { NextResponse } from 'next/server'
import { apiAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { ensureValidToken } from '@/lib/services/token-refresh'
import { cacheImageInBackground } from '@/lib/images/catalog-cache'
import { ZAMAN_ASIMI_VERI } from '@/lib/fetch/zaman-asimi'

/*
 * Rota süre sınırı (2026-08-21 refine).
 *
 * Vercel varsayılanı **300 saniye**. Bu rota dış API çağırıyor; oradaki
 * `AbortSignal.timeout` isteği keser ama rotanın KENDİSİ (yeniden denemeler,
 * DB yazımı, arka plan işi) hâlâ dakikalarca sürebilir. `maxDuration` ikinci
 * ve son sınır: kullanıcı sonsuz bekleyen bir istekle kalmaz, fonksiyon
 * boşuna faturalanmaz.
 *
 * Değer, fetch zaman aşımının ÜSTÜNDE seçildi ki normal yavaşlık burada
 * değil, kendi katmanında yakalansın ve hata mesajı anlamlı olsun.
 */
export const maxDuration = 30

/**
 * Track albüm kapağı — runtime proxy + lazy cache (2026-07-05, genişletildi 2026-07-14).
 *
 * Önce `tracks.image_url` (bizim kalıcı Storage kopyamız) kontrol edilir —
 * doluysa Spotify'a hiç gidilmez. Boşsa Spotify'dan canlı çekilir, yanıt
 * hemen döner, ARKA PLANDA (response'u bloklamadan) görsel indirilip
 * Storage'a yüklenir ve `tracks.image_url` güncellenir — bir sonraki istek
 * artık kendi kopyamızdan gelir (otorite: gorsel-kalici-altyapi-oneri.md).
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const oturum = await apiAuth()
  if (!oturum.ok) return oturum.response
  const user = oturum.user
  const { id: trackId } = await params

  const supabase = await createClient()
  const { data: track } = await supabase
    .from('tracks')
    .select('spotify_id, image_url')
    .eq('id', trackId)
    .single()

  if (!track?.spotify_id) {
    return NextResponse.json({ error: 'Track veya spotify_id bulunamadı' }, { status: 404 })
  }

  if (track.image_url) {
    return NextResponse.json(
      { images: [{ url: track.image_url, width: 640, height: 640 }] },
      { headers: { 'Cache-Control': 'public, max-age=86400, immutable' } },
    )
  }

  const token = await ensureValidToken(user.id, 'spotify')
  if (!token) {
    return NextResponse.json({ error: 'Spotify isn’t connected' }, { status: 400 })
  }

  const res = await fetch(`https://api.spotify.com/v1/tracks/${track.spotify_id}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(ZAMAN_ASIMI_VERI),
  })

  if (!res.ok) {
    return NextResponse.json({ error: `Spotify HTTP ${res.status}` }, { status: 502 })
  }

  const data = (await res.json()) as {
    album?: { images?: Array<{ url: string; width: number; height: number }> }
  }
  const images = data.album?.images ?? []

  if (images.length === 0) {
    return NextResponse.json({ error: 'No image' }, { status: 404 })
  }

  const bestImage = images[0]
  if (bestImage) {
    void cacheImageInBackground({
      table: 'tracks',
      rowId: trackId,
      sourceUrl: bestImage.url,
    })
  }

  return NextResponse.json(
    { images },
    {
      // Spotify görsel URL'leri kısa ömürlü — istemci kısa süre cache'lesin.
      headers: { 'Cache-Control': 'private, max-age=3600' },
    },
  )
}
