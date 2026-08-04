import 'server-only'

/**
 * Last.fm istemcisi — kütüphane DIŞI öneri kaynağı.
 *
 * ── Neden Last.fm? (ölçüldü 2026-08-04, canlı) ─────────────────────────────
 * Spotify'ın hazır keşif uçları bize KAPALI:
 *   `/recommendations`            → 404 (kaldırılmış)
 *   `/artists/{id}/related-artists` → 403
 *   `/artists/{id}/top-tracks`    → 403
 *   `/browse/new-releases`        → 403
 *   `/search`                     → 200 ✅ tek açık kapı
 *
 * Last.fm `artist.getsimilar` benzerlik skorlu liste veriyor
 * (Sade → Erykah Badu 1.00, Anita Baker 0.86). Doküman değil ölçüm söyledi.
 *
 * ⚠ Bilinen zayıflık (ölçüldü): küçük Türkçe sanatçılarda `track.getsimilar`
 * BOŞ dönüyor. Bu yüzden sanatçı-bazlı yol kullanılıyor, şarkı-bazlı değil.
 *
 * ── project rules §4.2 — dış API kuralları ─────────────────────────────────────
 * Döngüyle dış API'ye istek atan HER kod için istisnasız:
 *   · istekler arası ≥250ms
 *   · 429'da cooldown DB'ye YAZILIR
 *   · tur başında `is_blocked` kontrolü
 *   · `Retry-After` okunamazsa 1 saat varsay
 * Spotify'da 6,4 saat ceza yenmişti; aynı hata Last.fm'de tekrarlanmaz.
 */

import { isBlocked, setCooldown } from './cooldown'

const API = 'https://ws.audioscrobbler.com/2.0/'
const PROVIDER = 'lastfm'

/** İstekler arası zorunlu geçit (§4.2). */
const GATE_MS = 250

/** `Retry-After` okunamazsa varsayılan bekleme — sıfır olamaz (devre kesici ölür). */
const FALLBACK_COOLDOWN_MS = 60 * 60 * 1000

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

export interface SimilarArtist {
  name: string
  /** 0..1 — Last.fm'in benzerlik skoru. */
  match: number
}

export interface TopTrack {
  name: string
  artist: string
}

export class LastfmBlockedError extends Error {
  constructor(public readonly until: string) {
    super(`Last.fm cooldown aktif (${until})`)
    this.name = 'LastfmBlockedError'
  }
}

function apiKey(): string {
  const k = process.env.LAST_FM_API_KEY
  if (!k) throw new Error('LAST_FM_API_KEY tanımlı değil')
  return k
}

/**
 * Tek Last.fm çağrısı. 429'u DB'ye yazar ve fırlatır.
 *
 * ⚠ Geçit ÇAĞRIDAN SONRA değil ÖNCE uygulanmaz — çağıran döngü kendi
 * aralığını korur. Burada tek istek var; toplu iş `collectCandidates`'te.
 */
async function call<T>(params: Record<string, string>): Promise<T> {
  const qs = new URLSearchParams({ ...params, api_key: apiKey(), format: 'json' })
  const res = await fetch(`${API}?${qs.toString()}`, {
    headers: { 'User-Agent': 'Rosso/1.0 (+music identity app)' },
  })

  if (res.status === 429) {
    const h = res.headers.get('Retry-After')
    const secs = h ? Number(h) : NaN
    const ms = Number.isFinite(secs) && secs > 0 ? secs * 1000 : FALLBACK_COOLDOWN_MS
    await setCooldown(PROVIDER, ms, 'Last.fm 429')
    throw new LastfmBlockedError(new Date(Date.now() + ms).toISOString())
  }

  if (!res.ok) {
    throw new Error(`Last.fm ${res.status}`)
  }

  return (await res.json()) as T
}

interface SimilarResponse {
  similarartists?: { artist?: { name?: string; match?: string }[] }
}

/** Bir sanatçıya benzeyenler, benzerlik skoruyla. */
export async function getSimilarArtists(artist: string, limit = 10): Promise<SimilarArtist[]> {
  const json = await call<SimilarResponse>({
    method: 'artist.getsimilar',
    artist,
    limit: String(limit),
  })
  const list = json.similarartists?.artist ?? []
  return list
    .filter((a): a is { name: string; match?: string } => typeof a.name === 'string')
    .map((a) => ({ name: a.name, match: Number(a.match ?? 0) }))
    .filter((a) => Number.isFinite(a.match))
}

interface TopTracksResponse {
  toptracks?: { track?: { name?: string; artist?: { name?: string } }[] }
}

/** Sanatçının en çok dinlenen şarkıları. */
export async function getArtistTopTracks(artist: string, limit = 3): Promise<TopTrack[]> {
  const json = await call<TopTracksResponse>({
    method: 'artist.gettoptracks',
    artist,
    limit: String(limit),
  })
  const list = json.toptracks?.track ?? []
  return list
    .filter((t): t is { name: string; artist?: { name?: string } } => typeof t.name === 'string')
    .map((t) => ({ name: t.name, artist: t.artist?.name ?? artist }))
}

export interface RawCandidate {
  title: string
  artist: string
  /** Hangi DNA sanatçısına benzediği için önerildi — kullanıcıya gösterilir. */
  reasonArtist: string
  similarity: number
}

/**
 * DNA sanatçılarından aday şarkı havuzu toplar.
 *
 * ⚠ **Tur başında `is_blocked` kontrolü** (§4.2): bloklu isek hiç istek
 * atmayız — token bile almayız. Ceza süresini uzatmanın en kolay yolu
 * "bir deneyeyim" demektir.
 *
 * ⚠ Her istekten sonra 250ms geçit. `seedArtists` 5, `perArtist` 3 ise
 * 5 + 5 = 10 istek ≈ 2,5 saniye. Kullanıcı "yenile"ye bastığında bu kabul
 * edilebilir; daha büyük turlar cron'a taşınmalı.
 */
export async function collectCandidates(
  seedArtists: string[],
  opts: { similarPerSeed?: number; tracksPerArtist?: number; maxArtists?: number } = {},
): Promise<RawCandidate[]> {
  const blocked = await isBlocked(PROVIDER)
  if (blocked) throw new LastfmBlockedError(blocked)

  const similarPerSeed = opts.similarPerSeed ?? 10
  const tracksPerArtist = opts.tracksPerArtist ?? 3
  const maxArtists = opts.maxArtists ?? 10

  // 1) Benzer sanatçıları topla — en yüksek skoru koru (aynı sanatçı birden
  //    çok tohumdan gelebilir).
  const pool = new Map<string, { name: string; match: number; reason: string }>()
  for (const seed of seedArtists) {
    const similar = await getSimilarArtists(seed, similarPerSeed)
    for (const s of similar) {
      const prev = pool.get(s.name)
      if (!prev || s.match > prev.match) {
        pool.set(s.name, { name: s.name, match: s.match, reason: seed })
      }
    }
    await sleep(GATE_MS)
  }

  // 2) En yakın N sanatçının en iyi şarkıları.
  const top = [...pool.values()].sort((a, b) => b.match - a.match).slice(0, maxArtists)
  const out: RawCandidate[] = []
  for (const a of top) {
    try {
      const tracks = await getArtistTopTracks(a.name, tracksPerArtist)
      for (const t of tracks) {
        out.push({
          title: t.name,
          artist: t.artist,
          reasonArtist: a.reason,
          similarity: a.match,
        })
      }
    } catch (err) {
      // Tek sanatçının şarkıları alınamazsa tur DEVAM eder — bir eksik aday
      // yüzünden tüm öneri akışını düşürmek orantısız. Ama cooldown hatası
      // farklı: o yukarı fırlar ve turu durdurur.
      if (err instanceof LastfmBlockedError) throw err
    }
    await sleep(GATE_MS)
  }

  return out
}
