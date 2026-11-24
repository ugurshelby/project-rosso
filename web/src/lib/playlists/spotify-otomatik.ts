import 'server-only'

import { z } from 'zod'
import { checkGate, isBlocked, pacedFetch, record429, SCOPE_USER } from '@/lib/spotify/api-gate'
import { playlistlerKutuphanede } from '@/lib/spotify/kutuphane'
import { getSpotifyToken } from './spotify-target'

const BASE = 'https://api.spotify.com/v1'
const PAGE_SIZE = 50
const RECOVERY_PAGE_LIMIT = 20
const spotifyId = z.string().regex(/^[a-zA-Z0-9]{22}$/)
const playlistPage = z.object({
  items: z.array(z.object({
    id: spotifyId,
    description: z.string().nullable(),
    owner: z.object({ id: z.string().min(1) }),
  }).nullable()),
  next: z.string().nullable(),
})
const track = z.object({ id: spotifyId.nullish(), linked_from: z.object({ id: spotifyId }).nullish() })
const itemsPage = z.object({
  items: z.array(z.object({
    item: track.nullish(),
    track: track.nullish(),
    is_local: z.boolean().optional(),
  })),
  next: z.string().nullable(),
})

export class SpotifyCreateRejected extends Error {}
export class SpotifyPlaylistRemoved extends Error {}

async function spotifyToken(userId: string): Promise<string> {
  if ((await isBlocked('spotify')).blocked) throw new Error('Spotify cooldown is active')
  return getSpotifyToken(userId)
}

async function reserveSpotifyRequest(): Promise<void> {
  const gate = await checkGate(SCOPE_USER)
  if (!gate.allowed) throw new Error(`Spotify request deferred: ${gate.reason}`)
}

async function requestSpotify(token: string, path: string, init?: RequestInit): Promise<Response> {
  // POST /me/playlists must have exactly one network attempt. A 5xx or lost
  // connection may hide a successful creation.
  const response = await pacedFetch(`${BASE}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(8_000),
  })
  if (response.status === 429) {
    const header = response.headers.get('retry-after')
    const retryAfter = header === null ? null : Number(header)
    await record429(SCOPE_USER, retryAfter !== null && Number.isFinite(retryAfter) ? retryAfter : null, 'automatic playlist')
  }
  return response
}

async function readSpotify(token: string, path: string): Promise<unknown> {
  await reserveSpotifyRequest()
  const response = await requestSpotify(token, path)
  if (!response.ok) throw new Error(`Spotify read failed (${response.status})`)
  return response.json()
}

export async function prepareAutomaticSpotifyPlaylist(userId: string) {
  const token = await spotifyToken(userId)
  await reserveSpotifyRequest()
  return async (name: string, marker: string): Promise<string> => {
    const response = await requestSpotify(token, '/me/playlists', {
      method: 'POST',
      body: JSON.stringify({ name, description: marker, public: false }),
    })
    if ([400, 401, 403, 429].includes(response.status)) {
      throw new SpotifyCreateRejected(`Spotify rejected playlist creation (${response.status})`)
    }
    if (!response.ok) throw new Error(`Spotify playlist creation uncertain (${response.status})`)
    return z.object({ id: spotifyId }).parse(await response.json()).id
  }
}

export async function findAutomaticSpotifyPlaylist(userId: string, marker: string, deadline?: number): Promise<string | null> {
  const token = await spotifyToken(userId)
  const me = z.object({ id: z.string().min(1) }).parse(await readSpotify(token, '/me'))
  for (let page = 0; page < RECOVERY_PAGE_LIMIT; page++) {
    if (deadline !== undefined && Date.now() >= deadline) throw new Error('Spotify recovery deferred to the next run')
    const result = playlistPage.parse(await readSpotify(token, `/me/playlists?limit=${PAGE_SIZE}&offset=${page * PAGE_SIZE}`))
    const match = result.items.find((item) => item?.owner.id === me.id && item.description === marker)
    if (match) return match.id
    if (!result.next) return null
  }
  throw new Error('Spotify playlist recovery reached the page limit')
}

export async function readAutomaticSpotifyItems(userId: string, playlistId: string, verifyMembership: boolean): Promise<string[]> {
  const id = spotifyId.parse(playlistId)
  const token = await spotifyToken(userId)
  if (verifyMembership) {
    const membership = (await playlistlerKutuphanede(token, [id])).get(id)
    if (membership === false) throw new SpotifyPlaylistRemoved('Playlist removed from Spotify')
    if (membership === undefined) throw new Error('Spotify playlist membership could not be verified')
  }
  const ids: string[] = []
  for (let page = 0; page < 2; page++) {
    const result = itemsPage.parse(await readSpotify(token, `/playlists/${id}/items?limit=${PAGE_SIZE}&offset=${page * PAGE_SIZE}`))
    for (const entry of result.items) {
      const song = entry.item ?? entry.track
      ids.push(!entry.is_local && song ? (song.linked_from?.id ?? song.id ?? '') : '')
    }
    if (!result.next) return ids
  }
  throw new Error('Spotify playlist contains more than 100 items')
}

export async function replaceAutomaticSpotifyItems(userId: string, playlistId: string, trackIds: string[]): Promise<void> {
  const id = spotifyId.parse(playlistId)
  const uris = z.array(spotifyId).min(1).max(100).parse(trackIds).map((trackId) => `spotify:track:${trackId}`)
  const token = await spotifyToken(userId)
  await reserveSpotifyRequest()
  const response = await requestSpotify(token, `/playlists/${id}/items`, {
    method: 'PUT',
    body: JSON.stringify({ uris }),
  })
  if (!response.ok) throw new Error(`Spotify playlist write failed (${response.status})`)
}
