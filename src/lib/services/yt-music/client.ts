import 'server-only'

/**
 * YT Music TS client — Python worker'a HTTP atar.
 * Worker down olursa { available: false } döner, exception atmaz.
 *
 * ⚠️ ytmusicapi Python kütüphanesi — worker'da koşar, Edge/Node'da değil.
 */

const WORKER_URL = process.env.YT_WORKER_URL ?? 'http://localhost:8000'

/**
 * Worker /yt/* endpoint'leri paylaşılan gizli anahtarla korunur (Fable 5
 * denetimi 2026-07-04). Tanımlıysa X-Worker-Secret header'ı eklenir; yoksa
 * (yerel dev) boş — worker tarafındaki kontrol de o durumda atlanır.
 */
export function workerSecretHeaders(): Record<string, string> {
  const secret = process.env.WORKER_SHARED_SECRET
  return secret ? { 'X-Worker-Secret': secret } : {}
}

interface WorkerResponse<T> {
  available: true
  data: T
}

interface WorkerUnavailable {
  available: false
  error?: string
}

type WorkerResult<T> = WorkerResponse<T> | WorkerUnavailable

async function workerFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<WorkerResult<T>> {
  try {
    const res = await fetch(`${WORKER_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...workerSecretHeaders(),
        ...(options.headers ?? {}),
      },
      signal: AbortSignal.timeout(30_000),
    })

    if (!res.ok) {
      return { available: false, error: `Worker HTTP ${res.status}` }
    }

    const data = (await res.json()) as T
    return { available: true, data }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Worker unavailable'
    return { available: false, error: message }
  }
}

export interface YtPlaylist {
  playlistId: string
  title: string
  count?: number
}

export interface YtTrack {
  videoId: string
  title: string
  artists?: Array<{ name: string }>
  duration_seconds?: number
  videoType?: string
}

/** Checks if the YT Music worker is reachable. */
export async function checkYtWorkerHealth(): Promise<boolean> {
  const result = await workerFetch<{ status: string }>('/health')
  return result.available && result.data.status === 'ok'
}

/** Gets user's YT Music playlists. */
export async function getYtPlaylists(
  oauthToken: object,
): Promise<WorkerResult<YtPlaylist[]>> {
  return workerFetch<YtPlaylist[]>('/yt/playlists', {
    method: 'POST',
    body: JSON.stringify({ oauth_token: oauthToken }),
  })
}

/** Searches YT Music for a song (ATV preference). */
export async function searchYtSong(
  oauthToken: object,
  title: string,
  artist: string,
  durationMs?: number,
): Promise<WorkerResult<YtTrack | null>> {
  return workerFetch<YtTrack | null>('/yt/search', {
    method: 'POST',
    body: JSON.stringify({ oauth_token: oauthToken, title, artist, duration_ms: durationMs }),
  })
}

/** Creates a YT Music PRIVATE playlist. */
export async function createYtPlaylist(
  oauthToken: object,
  title: string,
  description?: string,
): Promise<WorkerResult<{ playlistId: string | null }>> {
  return workerFetch<{ playlistId: string | null }>('/yt/playlists/create', {
    method: 'POST',
    body: JSON.stringify({ oauth_token: oauthToken, title, description }),
  })
}

/** Adds video IDs to a YT Music playlist. */
export async function addYtPlaylistItems(
  oauthToken: object,
  playlistId: string,
  videoIds: string[],
): Promise<WorkerResult<{ success: boolean }>> {
  return workerFetch<{ success: boolean }>('/yt/playlists/add-items', {
    method: 'POST',
    body: JSON.stringify({ oauth_token: oauthToken, playlist_id: playlistId, video_ids: videoIds }),
  })
}

/** Gets all tracks in a YT Music playlist. */
export async function getYtPlaylistTracks(
  oauthToken: object,
  playlistId: string,
): Promise<WorkerResult<YtTrack[]>> {
  return workerFetch<YtTrack[]>('/yt/playlists/tracks', {
    method: 'POST',
    body: JSON.stringify({ oauth_token: oauthToken, playlist_id: playlistId }),
  })
}

// ─── Resmi YouTube Data API v3 tabanlı yazma (ytmusicapi iç API'si kırık — bkz.
// docs/plans/.../FAZ P3.6) ──────────────────────────────────────────────────

export interface YtOfficialSearchResult {
  video_id: string
  title: string
  channel_title: string
}

/** Resmi search.list ile şarkı için en iyi video eşleşmesini bulur (429 = kota doldu). */
export async function searchYtVideoOfficial(
  accessToken: string,
  title: string,
  artist: string,
): Promise<WorkerResult<YtOfficialSearchResult | null>> {
  const result = await workerFetch<{ data: YtOfficialSearchResult | null }>('/yt/official/search', {
    method: 'POST',
    body: JSON.stringify({ access_token: accessToken, title, artist }),
  })
  if (!result.available) return result
  return { available: true, data: result.data.data }
}

/** Resmi playlists.insert ile PRIVATE playlist oluşturur. */
export async function createYtPlaylistOfficial(
  accessToken: string,
  title: string,
  description?: string,
): Promise<WorkerResult<{ playlistId: string }>> {
  return workerFetch<{ playlistId: string }>('/yt/official/playlists/create', {
    method: 'POST',
    body: JSON.stringify({ access_token: accessToken, title, description }),
  })
}

export type YtOfficialAddItemStatus = 'added' | 'duplicate_skipped' | 'not_found'

/** Resmi playlistItems.insert ile playliste tek video ekler. */
export async function addYtPlaylistItemOfficial(
  accessToken: string,
  playlistId: string,
  videoId: string,
): Promise<WorkerResult<{ status: YtOfficialAddItemStatus }>> {
  return workerFetch<{ status: YtOfficialAddItemStatus }>('/yt/official/playlists/add-item', {
    method: 'POST',
    body: JSON.stringify({ access_token: accessToken, playlist_id: playlistId, video_id: videoId }),
  })
}
