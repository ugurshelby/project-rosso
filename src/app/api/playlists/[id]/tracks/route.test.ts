// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/auth', () => ({
  getCurrentUser: vi.fn(),
}))
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}))
vi.mock('@/lib/services/token-refresh', () => ({
  ensureValidToken: vi.fn(),
}))
vi.mock('@/lib/security/rate-limit', () => ({
  checkRateLimit: vi.fn(() => ({ allowed: true, remaining: 19, resetAt: Date.now() + 60_000 })),
}))

import { POST, DELETE } from './route'
import { getCurrentUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { ensureValidToken } from '@/lib/services/token-refresh'
import { checkRateLimit } from '@/lib/security/rate-limit'

describe('POST /api/playlists/[id]/tracks', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns 401 when not authenticated', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    const req = new Request('http://localhost/api/playlists/pl1/tracks', {
      method: 'POST',
      body: JSON.stringify({ spotifyTrackId: 't1' }),
    })
    const res = await POST(req as any, { params: Promise.resolve({ id: 'pl1' }) })
    expect(res.status).toBe(401)
  })

  it('returns 429 when rate limited', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({ id: 'u1' } as any)
    vi.mocked(checkRateLimit).mockReturnValue({ allowed: false, remaining: 0, resetAt: Date.now() + 60_000 } as any)
    const req = new Request('http://localhost/api/playlists/pl1/tracks', {
      method: 'POST',
      body: JSON.stringify({ spotifyTrackId: 't1' }),
    })
    const res = await POST(req as any, { params: Promise.resolve({ id: 'pl1' }) })
    expect(res.status).toBe(429)
  })

  it('calls Spotify add-tracks endpoint and updates snapshot_id on success', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({ id: 'u1' } as any)
    vi.mocked(checkRateLimit).mockReturnValue({ allowed: true, remaining: 19, resetAt: Date.now() + 60_000 } as any)
    vi.mocked(ensureValidToken).mockResolvedValue('valid-token')

    const mockPlaylistRow = { platform_id: 'spotify-pl-1' }
    const updateMock = vi.fn().mockReturnThis()
    const eqMock = vi.fn().mockReturnThis()
    const mockSupabase = {
      from: vi.fn(() => ({
        select: vi.fn().mockReturnThis(),
        eq: eqMock,
        single: vi.fn().mockResolvedValue({ data: mockPlaylistRow }),
        update: updateMock,
      })),
    }
    vi.mocked(createClient).mockResolvedValue(mockSupabase as any)

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ snapshot_id: 'new-snap' }),
    }) as any

    const req = new Request('http://localhost/api/playlists/pl1/tracks', {
      method: 'POST',
      body: JSON.stringify({ spotifyTrackId: 't1' }),
    })
    const res = await POST(req as any, { params: Promise.resolve({ id: 'pl1' }) })

    expect(res.status).toBe(200)
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/playlists/spotify-pl-1/items'),
      expect.objectContaining({ method: 'POST' }),
    )
  })
})

describe('DELETE /api/playlists/[id]/tracks', () => {
  beforeEach(() => vi.clearAllMocks())

  it('sends snapshot_id for concurrent-change protection', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({ id: 'u1' } as any)
    vi.mocked(ensureValidToken).mockResolvedValue('valid-token')
    vi.mocked(checkRateLimit).mockReturnValue({ allowed: true, remaining: 19, resetAt: Date.now() + 60_000 } as any)

    const mockPlaylistRow = { platform_id: 'spotify-pl-1', snapshot_id: 'current-snap' }
    const mockSupabase = {
      from: vi.fn(() => ({
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockPlaylistRow }),
        update: vi.fn().mockReturnThis(),
      })),
    }
    vi.mocked(createClient).mockResolvedValue(mockSupabase as any)

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ snapshot_id: 'newer-snap' }),
    }) as any

    const req = new Request('http://localhost/api/playlists/pl1/tracks', {
      method: 'DELETE',
      body: JSON.stringify({ spotifyTrackId: 't1' }),
    })
    const res = await DELETE(req as any, { params: Promise.resolve({ id: 'pl1' }) })

    expect(res.status).toBe(200)
    const fetchCall = vi.mocked(global.fetch).mock.calls[0]
    const body = JSON.parse((fetchCall[1] as RequestInit).body as string)
    expect(body.snapshot_id).toBe('current-snap')
  })

  it('sends items field (not tracks) matching Spotify current API schema', async () => {
    // Canlı doğrulandı (2026-07-02): Spotify'ın DELETE /playlists/{id}/items
    // endpoint'i "tracks: [{uri}]" değil "items: [{uri}]" bekliyor —
    // eski "tracks" formatı deprecated endpoint'e ait, 400 "No uris provided" verir.
    vi.mocked(getCurrentUser).mockResolvedValue({ id: 'u1' } as any)
    vi.mocked(ensureValidToken).mockResolvedValue('valid-token')
    vi.mocked(checkRateLimit).mockReturnValue({ allowed: true, remaining: 19, resetAt: Date.now() + 60_000 } as any)

    const mockPlaylistRow = { platform_id: 'spotify-pl-1', snapshot_id: 'current-snap' }
    const mockSupabase = {
      from: vi.fn(() => ({
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockPlaylistRow }),
        update: vi.fn().mockReturnThis(),
      })),
    }
    vi.mocked(createClient).mockResolvedValue(mockSupabase as any)

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ snapshot_id: 'newer-snap' }),
    }) as any

    const req = new Request('http://localhost/api/playlists/pl1/tracks', {
      method: 'DELETE',
      body: JSON.stringify({ spotifyTrackId: 't1' }),
    })
    await DELETE(req as any, { params: Promise.resolve({ id: 'pl1' }) })

    const fetchCall = vi.mocked(global.fetch).mock.calls[0]
    const body = JSON.parse((fetchCall[1] as RequestInit).body as string)
    expect(body.items).toEqual([{ uri: 'spotify:track:t1' }])
    expect(body.tracks).toBeUndefined()
  })
})
