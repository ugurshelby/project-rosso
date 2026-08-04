import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth/index'
import { createClient } from '@/lib/supabase/server'
import { canUseRosetta, rosettaForbidden } from '@/lib/rosetta/access'
import { collectCandidates, LastfmBlockedError } from '@/lib/rosetta/lastfm'
import { resolveCandidates } from '@/lib/rosetta/spotify-match'
import { RateLimitedError } from '@/lib/playlists/fetch-retry'
import { getExternalSuggestions, getPlaylistDnaArtists } from '@/lib/rosetta/queries'

/**
 * POST /api/rosetta/discover — bir playlist için KÜTÜPHANE DIŞI öneri çeker.
 *
 * Efendim'in asıl istediği bu: *"hiç dinlemediğim şarkıları sen bana
 * önereceksin, şu playliste bu şarkılar iyi gider"*. Kütüphanede olmayan
 * şarkılar buradan gelir.
 *
 * Akış:
 *   1. Playlist'in DNA sanatçıları (5 referans)
 *   2. Last.fm → benzer sanatçılar → onların en iyi şarkıları
 *   3. Spotify `/search` → gerçek `spotify_id` (bulunamayan ELENİR)
 *   4. DB'ye yaz (upsert — tekrar çekimde çoğalmaz)
 *
 * ⚠ Bu rota dış API'ye istek atar. Kullanıcı "yenile"ye basınca çalışır
 * (Efendim'in kararı: cron değil, istek üzerine). ~10 Last.fm + ~30 Spotify
 * çağrısı, 250ms geçitle ≈ 10 saniye.
 *
 * ⚠ Rate limit DÜRÜSTÇE bildirilir — "başarısız" deyip geçmek kullanıcıyı
 * tekrar denemeye iter, bu da cezayı uzatır (§4.2).
 */

export const maxDuration = 60

/** GET ?playlist=<id> — mevcut dış önerileri okur. Dış API'ye DOKUNMAZ. */
export async function GET(request: Request) {
  const user = await getCurrentUser()
  if (!user) return rosettaForbidden()
  if (!canUseRosetta(user.email)) return rosettaForbidden()

  const playlistId = new URL(request.url).searchParams.get('playlist')
  if (!playlistId) {
    return NextResponse.json({ error: 'missing_playlist' }, { status: 400 })
  }

  const suggestions = await getExternalSuggestions(user.id, playlistId, 20)
  return NextResponse.json({ ok: true, suggestions })
}

/**
 * PATCH — dış aday için karar: `add` (Spotify'a eklenmeyi bekler) ya da
 * `never` (bir daha hiçbir yerde önerilmesin).
 *
 * ⚠ `add` doğrudan Spotify'a YAZMAZ. `rosetta_track_decision`'a yazılamaz
 * çünkü o tablo `track_id` (bizim uuid) bekliyor ve bu şarkı `tracks`'ta yok.
 * Bu yüzden şarkı önce `tracks`'a eklenir, sonra karar yazılır — böylece
 * mevcut iki aşamalı senkron akışı değişmeden çalışır.
 */
export async function PATCH(request: Request) {
  const user = await getCurrentUser()
  if (!user) return rosettaForbidden()
  if (!canUseRosetta(user.email)) return rosettaForbidden()

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 })
  }

  const { candidate_id, action, playlist_id } = (body ?? {}) as Record<string, unknown>
  if (typeof candidate_id !== 'string' || !candidate_id) {
    return NextResponse.json({ error: 'invalid_candidate' }, { status: 400 })
  }
  if (action !== 'add' && action !== 'never') {
    return NextResponse.json({ error: 'invalid_action' }, { status: 400 })
  }
  if (typeof playlist_id !== 'string' || !playlist_id) {
    return NextResponse.json({ error: 'invalid_playlist_id' }, { status: 400 })
  }

  const supabase = await createClient()
  const { data: cand } = await supabase
    .from('rosetta_external_candidate')
    .select('spotify_id, title, artist_name, album, image_url, release_year')
    .eq('user_id', user.id)
    .eq('id', candidate_id)
    .maybeSingle()

  if (!cand) return NextResponse.json({ error: 'candidate_not_found' }, { status: 404 })

  if (action === 'never') {
    // ⚠ KÜRESEL red (0205): playlist'ten bağımsız. `track_id` NULL —
    // şarkı `tracks`'ta yok, kimlik `spotify_track_id` ile taşınır.
    const { error } = await supabase.from('rosetta_never_suggest').upsert(
      {
        user_id: user.id,
        spotify_track_id: cand.spotify_id,
        title: cand.title,
        reason: 'keşif önerisi reddedildi',
      },
      { onConflict: 'user_id,spotify_track_id' },
    )
    if (error) {
      return NextResponse.json({ error: 'save_failed', detail: error.message }, { status: 500 })
    }
    return NextResponse.json({ ok: true, action: 'never' })
  }

  // action === 'add': şarkıyı `tracks`'a al, sonra normal karar akışına sok.
  const { data: existing } = await supabase
    .from('tracks')
    .select('id')
    .eq('spotify_id', cand.spotify_id)
    .maybeSingle()

  let trackId = existing?.id ?? null
  if (!trackId) {
    const { data: inserted, error: insErr } = await supabase
      .from('tracks')
      .insert({
        spotify_id: cand.spotify_id,
        title: cand.title,
        artists: [cand.artist_name],
        album: cand.album,
        image_url: cand.image_url,
        release_year: cand.release_year,
      })
      .select('id')
      .single()
    if (insErr || !inserted) {
      return NextResponse.json(
        { error: 'track_insert_failed', detail: insErr?.message },
        { status: 500 },
      )
    }
    trackId = inserted.id
  }

  // ⚠ `synced_at: null` — iki aşamalı senkron korunur: işaretlenir, kullanıcı
  // "senkronla" deyince Spotify'a gider.
  const { error: decErr } = await supabase.from('rosetta_track_decision').upsert(
    {
      user_id: user.id,
      playlist_id,
      track_id: trackId,
      decision: 'add',
      synced_at: null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,playlist_id,track_id' },
  )
  if (decErr) {
    return NextResponse.json({ error: 'save_failed', detail: decErr.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true, action: 'add', track_id: trackId })
}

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

  // 1) DNA sanatçıları — öneri bunlara benzeyenlerden çıkar.
  const seeds = await getPlaylistDnaArtists(user.id, playlist_id, 5)
  if (seeds.length === 0) {
    // Playlist boş ya da dinlenmemiş: öneri üretecek dayanak yok. Bunu
    // "hata" saymak yanlış olurdu — sebebi söylenir.
    return NextResponse.json(
      { ok: true, added: 0, reason: 'no_dna', message: 'Bu listenin yeterli dinleme geçmişi yok' },
    )
  }

  try {
    // 2) Last.fm: benzer sanatçılar → aday şarkılar
    const raw = await collectCandidates(seeds, {
      similarPerSeed: 10,
      tracksPerArtist: 3,
      maxArtists: 10,
    })
    if (raw.length === 0) {
      // ⚠ Ölçüldü: küçük Türkçe sanatçılarda Last.fm boş dönebiliyor.
      // Sessizce "0 öneri" demek yerine nedeni söylenir.
      return NextResponse.json({
        ok: true,
        added: 0,
        reason: 'lastfm_empty',
        message: 'Last.fm bu sanatçılar için benzer sonuç döndürmedi',
      })
    }

    // 3) Spotify'da bul — bulunamayan ELENİR
    const { matched, notFound } = await resolveCandidates(user.id, raw, 30)

    // 4) Kaydet. `onConflict` ile tekrar çekimde çoğalmaz; skor güncellenir.
    const supabase = await createClient()
    let added = 0
    if (matched.length > 0) {
      const rows = matched.map((m) => ({
        user_id: user.id,
        playlist_id,
        title: m.title,
        artist_name: m.artistName,
        spotify_id: m.spotifyId,
        album: m.album,
        image_url: m.imageUrl,
        release_year: m.releaseYear,
        preview_url: m.previewUrl,
        reason_artist: m.reasonArtist,
        similarity: m.similarity,
        source: 'lastfm' as const,
        fetched_at: new Date().toISOString(),
      }))
      const { error, count } = await supabase
        .from('rosetta_external_candidate')
        .upsert(rows, { onConflict: 'user_id,playlist_id,spotify_id', count: 'exact' })
      if (error) {
        return NextResponse.json({ error: 'save_failed', detail: error.message }, { status: 500 })
      }
      added = count ?? rows.length
    }

    return NextResponse.json({
      ok: true,
      added,
      candidates: raw.length,
      not_found_on_spotify: notFound,
      seeds,
    })
  } catch (err) {
    if (err instanceof LastfmBlockedError) {
      return NextResponse.json(
        { error: 'lastfm_cooldown', until: err.until, message: 'Last.fm geçici olarak kapalı' },
        { status: 429 },
      )
    }
    if (err instanceof RateLimitedError) {
      return NextResponse.json(
        {
          error: 'spotify_rate_limited',
          retry_after_seconds: Math.max(0, Math.round(err.retryAfterMs / 1000)),
        },
        { status: 429 },
      )
    }
    return NextResponse.json(
      { error: 'discover_failed', detail: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    )
  }
}
