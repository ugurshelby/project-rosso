import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/auth', () => ({
  requireAuth: vi.fn(async () => ({ id: 'u1' })),
}))

const migratePlaylistMock = vi.fn()
vi.mock('@/lib/migration/engine', () => ({
  migratePlaylist: (...args: unknown[]) => migratePlaylistMock(...args),
  listMigrationJobs: vi.fn(async () => []),
}))

import { POST } from './route'

describe('POST /api/migrate', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    migratePlaylistMock.mockResolvedValue({
      jobId: 'job-1',
      matched: 5,
      total: 5,
      unmatched: [],
      status: 'completed',
    })
  })

  it('passes autoSync=true to migratePlaylist when requested', async () => {
    const req = new Request('http://localhost/api/migrate', {
      method: 'POST',
      body: JSON.stringify({
        playlistId: 'a1b2c3d4-e5f6-4789-a012-3456789abcde',
        playlistName: 'My Playlist',
        source: 'spotify',
        target: 'yt_music',
        autoSync: true,
      }),
    })
    const res = await POST(req)

    expect(res.status).toBe(201)
    expect(migratePlaylistMock).toHaveBeenCalledWith(
      'u1',
      'a1b2c3d4-e5f6-4789-a012-3456789abcde',
      'spotify',
      'yt_music',
      'My Playlist',
      { autoSync: true },
    )
  })

  it('defaults autoSync to false when not provided', async () => {
    const req = new Request('http://localhost/api/migrate', {
      method: 'POST',
      body: JSON.stringify({
        playlistId: 'a1b2c3d4-e5f6-4789-a012-3456789abcde',
        playlistName: 'My Playlist',
        source: 'spotify',
        target: 'yt_music',
      }),
    })
    const res = await POST(req)

    expect(res.status).toBe(201)
    expect(migratePlaylistMock).toHaveBeenCalledWith(
      'u1',
      'a1b2c3d4-e5f6-4789-a012-3456789abcde',
      'spotify',
      'yt_music',
      'My Playlist',
      { autoSync: false },
    )
  })
})
