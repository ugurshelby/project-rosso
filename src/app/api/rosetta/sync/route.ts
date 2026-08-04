import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth/index'
import { createClient } from '@/lib/supabase/server'
import { canUseRosetta, rosettaForbidden } from '@/lib/rosetta/access'
import { getPendingSync, getPlaylistHeader } from '@/lib/rosetta/queries'
import { addTracksToSpotify, removeTracksFromSpotify } from '@/lib/playlists/spotify-target'
import { RateLimitedError } from '@/lib/playlists/fetch-retry'

/**
 * POST /api/rosetta/sync — işaretlenen kararları Spotify'a UYGULAR.
 *
 * ⚠ Bu, Rosetta'nın dış dünyaya yazan TEK yeridir. Kullanıcı önce Rosso'da
 * işaretler (`/api/rosetta/decision`), sonra buraya gelir — iki aşama
 * (Efendim'in kararı 2026-08-04). Silme GERİ ALINAMAZ.
 *
 * ⚠ `synced_at` yalnız GERÇEKTEN uygulanan şarkılar için yazılır. Spotify
 * batch'i yarıda kalırsa kalanlar işaretsiz durur ve bir sonraki senkronda
 * tekrar denenir. Toplu `update` yapılsaydı hiç gitmemiş şarkılar
 * "gönderildi" görünür, kullanıcı playlist'inin temizlendiğini sanardı.
 *
 * ⚠ GET yok: senkron yan etkili bir eylemdir, önizlemesi
 * `rosetta_pending_sync` ile sayfada zaten gösterilir.
 */

export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user) return rosettaForbidden()
  if (!canUseRosetta(user.email)) return rosettaForbidden()

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 })
  }

  const { playlist_id } = (body ?? {}) as Record<string, unknown>
  if (typeof playlist_id !== 'string' || !playlist_id) {
    return NextResponse.json({ error: 'invalid_playlist_id' }, { status: 400 })
  }

  const header = await getPlaylistHeader(user.id, playlist_id)
  if (!header) {
    return NextResponse.json({ error: 'playlist_not_found' }, { status: 404 })
  }
  if (!header.spotify_id) {
    // Playlist Spotify'da yok (yalnız bizde). Sessizce başarı dönmek yanlış
    // olurdu — kullanıcı senkronlandığını sanır.
    return NextResponse.json({ error: 'playlist_not_on_spotify' }, { status: 409 })
  }

  const pending = await getPendingSync(user.id, playlist_id)
  if (pending.length === 0) {
    return NextResponse.json({ ok: true, added: 0, removed: 0, skipped: [] })
  }

  // Spotify id'si olmayanlar senkronlanamaz — SESSİZCE ATLANMAZ, kullanıcıya
  // isimleriyle bildirilir. (Ölçüldü 2026-08-04: el yapımı listelerdeki 1.400
  // şarkının tamamında `spotify_id` dolu; yine de yeni keşifler id'siz gelebilir.)
  const skipped = pending.filter((p) => !p.spotify_track_id).map((p) => p.title)
  const usable = pending.filter((p) => p.spotify_track_id)

  const toAdd = usable.filter((p) => p.decision === 'add')
  const toRemove = usable.filter((p) => p.decision === 'remove')

  const supabase = await createClient()
  const now = new Date().toISOString()
  let added = 0
  let removed = 0
  const errors: string[] = []

  /** Yalnız gerçekten uygulanan şarkıları işaretler. */
  async function markSynced(trackIds: string[]) {
    if (trackIds.length === 0) return
    await supabase
      .from('rosetta_track_decision')
      .update({ synced_at: now })
      .eq('user_id', user!.id)
      .eq('playlist_id', playlist_id as string)
      .in('track_id', trackIds)
  }

  try {
    if (toAdd.length > 0) {
      const res = await addTracksToSpotify(
        user.id,
        header.spotify_id,
        toAdd.map((p) => p.spotify_track_id as string),
      )
      added = res.addedCount
      // ⚠ `addedCount` batch bazında ilerler; ilk N şarkı gerçekten gitti.
      await markSynced(toAdd.slice(0, added).map((p) => p.track_id))
      if (res.events.length > 0) errors.push('Bazı eklemeler tamamlanamadı')
    }

    if (toRemove.length > 0) {
      const res = await removeTracksFromSpotify(
        user.id,
        header.spotify_id,
        toRemove.map((p) => p.spotify_track_id as string),
      )
      removed = res.removedCount
      await markSynced(toRemove.slice(0, removed).map((p) => p.track_id))
      if (res.events.length > 0) errors.push('Bazı çıkarmalar tamamlanamadı')
    }
  } catch (err) {
    // Rate limit DÜRÜSTÇE bildirilir — "başarısız" deyip geçmek kullanıcıyı
    // tekrar tekrar denemeye iter, bu da cezayı uzatır (§4.2).
    if (err instanceof RateLimitedError) {
      return NextResponse.json(
        {
          error: 'rate_limited',
          retry_after_seconds: Math.round(err.retryAfterMs / 1000),
          added,
          removed,
        },
        { status: 429 },
      )
    }
    return NextResponse.json(
      { error: 'sync_failed', detail: err instanceof Error ? err.message : String(err), added, removed },
      { status: 500 },
    )
  }

  return NextResponse.json({ ok: true, added, removed, skipped, errors })
}
