import 'server-only'

import { getSpotifyToken } from '@/lib/playlists/spotify-target'
import { fetchWithRetry, RateLimitedError } from '@/lib/playlists/fetch-retry'
import { isBlocked, setCooldown } from './cooldown'

/**
 * Last.fm adaylarını Spotify'da bulur.
 *
 * Last.fm "Neon Roses — The Technicolors" der; Spotify'a ekleyebilmek için
 * `spotify:track:<id>` gerekir. Köprü burası.
 *
 * ⚠ **`/search` TEK açık kapı** (ölçüldü 2026-08-04): `/recommendations` 404,
 * `/related-artists` 403, `/top-tracks` 403, `/new-releases` 403.
 *
 * ⚠ Bulunamayan aday DÖNDÜRÜLMEZ (Efendim'in kararı): ekleyemeyeceğin bir
 * şarkıyı listede göstermek boş umut üretir.
 *
 * ⚠ §4.2: 250ms geçit · 429'da cooldown DB'ye · tur başında `is_blocked`.
 */

const GATE_MS = 250
const PROVIDER = 'spotify'
const FALLBACK_COOLDOWN_MS = 60 * 60 * 1000

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

export interface MatchedTrack {
  spotifyId: string
  title: string
  artistName: string
  album: string | null
  imageUrl: string | null
  releaseYear: number | null
  previewUrl: string | null
}

interface SearchResponse {
  tracks?: {
    items?: {
      id?: string
      name?: string
      preview_url?: string | null
      artists?: { name?: string }[]
      album?: {
        name?: string
        release_date?: string
        images?: { url?: string }[]
      }
    }[]
  }
}

/** Türkçe/aksanlı adları karşılaştırmak için sadeleştirir. */
function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[çğıiöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', i: 'i', ö: 'o', ş: 's', ü: 'u' })[c] ?? c)
    // "- Remaster", "(feat. X)" gibi ekler eşleşmeyi bozar
    .replace(/\s*[-–(].*$/, '')
    .replace(/[^a-z0-9]+/g, '')
    .trim()
}

/**
 * Tek aday için Spotify araması. Bulunamazsa `null`.
 *
 * ⚠ İlk sonucu körlemesine ALMAZ: hem ad hem sanatçı normalize edilip
 * karşılaştırılır. Aksi hâlde "Clouds" araması bambaşka bir şarkı getirir ve
 * kullanıcı listesine yabancı bir parça eklerdi.
 */
export async function findOnSpotify(
  userId: string,
  title: string,
  artist: string,
): Promise<MatchedTrack | null> {
  const token = await getSpotifyToken(userId)
  const q = `track:${title} artist:${artist}`
  const url = `https://api.spotify.com/v1/search?q=${encodeURIComponent(q)}&type=track&limit=5`

  let res: Response
  try {
    res = await fetchWithRetry(url, { headers: { Authorization: `Bearer ${token}` } })
  } catch (err) {
    if (err instanceof RateLimitedError) {
      await setCooldown(PROVIDER, err.retryAfterMs || FALLBACK_COOLDOWN_MS, 'Spotify 429 (arama)')
    }
    throw err
  }

  if (!res.ok) return null

  const json = (await res.json()) as SearchResponse
  const items = json.tracks?.items ?? []
  const wantTitle = normalize(title)
  const wantArtist = normalize(artist)

  for (const it of items) {
    if (!it.id || !it.name) continue
    const gotTitle = normalize(it.name)
    const artists = it.artists ?? []
    const artistOk = artists.some((a) => a.name && normalize(a.name) === wantArtist)
    // Ad tam eşleşme ya da biri diğerini kapsıyor (remaster/edit ekleri).
    const titleOk =
      gotTitle === wantTitle || gotTitle.startsWith(wantTitle) || wantTitle.startsWith(gotTitle)
    if (!artistOk || !titleOk) continue

    const year = it.album?.release_date ? Number(it.album.release_date.slice(0, 4)) : null
    return {
      spotifyId: it.id,
      title: it.name,
      artistName: artists[0]?.name ?? artist,
      album: it.album?.name ?? null,
      imageUrl: it.album?.images?.[0]?.url ?? null,
      releaseYear: Number.isFinite(year) ? year : null,
      previewUrl: it.preview_url ?? null,
    }
  }

  return null
}

export interface RawCandidateInput {
  title: string
  artist: string
  reasonArtist: string
  similarity: number
}

export interface ResolvedCandidate extends MatchedTrack {
  reasonArtist: string
  similarity: number
}

/**
 * Aday listesini toplu eşler.
 *
 * ⚠ Tur başında `is_blocked` (§4.2) — bloklu isek token bile almayız.
 * ⚠ Her istek arası 250ms. 30 aday ≈ 7,5 saniye; "yenile" düğmesi için sınır
 * bu yüzden `maxLookups` ile tutuluyor.
 */
export async function resolveCandidates(
  userId: string,
  candidates: RawCandidateInput[],
  maxLookups = 30,
): Promise<{ matched: ResolvedCandidate[]; notFound: number }> {
  const blocked = await isBlocked(PROVIDER)
  if (blocked) throw new RateLimitedError(new Date(blocked).getTime() - Date.now())

  const matched: ResolvedCandidate[] = []
  let notFound = 0
  const seen = new Set<string>()

  for (const c of candidates.slice(0, maxLookups)) {
    try {
      const m = await findOnSpotify(userId, c.title, c.artist)
      if (m && !seen.has(m.spotifyId)) {
        seen.add(m.spotifyId)
        matched.push({ ...m, reasonArtist: c.reasonArtist, similarity: c.similarity })
      } else if (!m) {
        notFound++
      }
    } catch (err) {
      // Rate limit turu DURDURUR — devam etmek cezayı uzatır.
      if (err instanceof RateLimitedError) throw err
      notFound++
    }
    await sleep(GATE_MS)
  }

  return { matched, notFound }
}
