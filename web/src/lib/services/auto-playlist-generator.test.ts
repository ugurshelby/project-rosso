import { beforeEach, describe, expect, it, vi } from 'vitest'
import { runAutoPlaylists } from './auto-playlist-generator'
import { SpotifyPlaylistRemoved } from '@/lib/playlists/spotify-otomatik'

const fake = vi.hoisted(() => ({
  from: vi.fn(),
  rpc: vi.fn(),
  create: vi.fn(),
  add: vi.fn(),
  replace: vi.fn(),
  read: vi.fn(),
  find: vi.fn(),
}))

vi.mock('@/lib/supabase/server', () => ({ createServiceClient: async () => fake }))
vi.mock('@/lib/playlists/spotify-target', () => ({
  createSpotifyPlaylist: fake.create,
  addTracksToSpotify: fake.add,
}))
vi.mock('@/lib/playlists/spotify-otomatik', () => ({
  prepareAutomaticSpotifyPlaylist: async () => fake.create,
  replaceAutomaticSpotifyItems: fake.replace,
  readAutomaticSpotifyItems: fake.read,
  findAutomaticSpotifyPlaylist: fake.find,
  SpotifyCreateRejected: class SpotifyCreateRejected extends Error {},
  SpotifyPlaylistRemoved: class SpotifyPlaylistRemoved extends Error {},
}))

const rule = {
  id: '10000000-0000-4000-8000-000000000001',
  user_id: '10000000-0000-4000-8000-000000000002',
  rule_type: 'top_month',
  track_count: 50,
  target_platforms: ['spotify'],
  sort_by: 'plays',
  enabled: true,
  name_format: null,
  last_run_at: null,
  created_at: '2024-02-01T00:00:00Z',
}

const trackIds = Array.from({ length: 50 }, (_, i) => `10000000-0000-4000-8000-${String(i + 10).padStart(12, '0')}`)
const spotifyIds = trackIds.map((_, i) => String(i + 10).padStart(22, '0'))
const now = new Date('2024-03-02T00:00:00Z')

type Row = Record<string, unknown>
type Reply = { data: Row[] | null; error: { message: string; code?: string } | null }

function database() {
  const rows: Record<string, Row[]> = {
    auto_playlist_rules: [{ ...rule }],
    auto_playlist_runs: [],
    user_preferences: [],
    play_events: [{ id: 'event', user_id: rule.user_id, played_at: '2024-02-29T00:00:00Z', incognito_mode: false }],
    tracks: trackIds.map((id, i) => ({ id, spotify_id: spotifyIds[i] })).reverse(),
  }
  let failCatalogue = false
  let failCompletion = false

  fake.from.mockImplementation((table: string) => {
    let filter = (_row: Row) => true
    let action: 'select' | 'insert' | 'update' = 'select'
    let write: Row = {}
    let limit = 1000
    let descending: string | null = null
    const restrict = (check: (row: Row) => boolean) => {
      const previous = filter
      filter = (row) => previous(row) && check(row)
      return query
    }
    const execute = (): Reply => {
      if (table === 'tracks' && failCatalogue) return { data: null, error: { message: 'catalogue offline' } }
      if (table === 'auto_playlist_runs' && write.status === 'completed' && failCompletion) {
        return { data: null, error: { message: 'completion offline' } }
      }
      if (action === 'insert') {
        if (write.id && rows[table].some((row) => row.id === write.id)) {
          return { data: null, error: { message: 'duplicate key', code: '23505' } }
        }
        rows[table].push({ ...write })
        return { data: [{ ...write }], error: null }
      }
      let matches = rows[table].filter(filter)
      if (descending) {
        const key = descending
        matches = matches.sort((a, b) => String(b[key]).localeCompare(String(a[key])))
      }
      if (action === 'update') matches.forEach((row) => Object.assign(row, write))
      return { data: matches.slice(0, limit).map((row) => ({ ...row })), error: null }
    }
    const query = {
      select: () => query,
      eq: (key: string, value: unknown) => restrict((row) => row[key] === value),
      lt: (key: string, value: string) => restrict((row) => String(row[key]) < value),
      gte: (key: string, value: string) => restrict((row) => String(row[key]) >= value),
      in: (key: string, values: unknown[]) => restrict((row) => values.includes(row[key])),
      not: (key: string) => restrict((row) => row[key] != null),
      is: (key: string, value: null) => restrict((row) => row[key] === value),
      limit: (count: number) => { limit = count; return query },
      order: (key: string, options: { ascending: boolean } = { ascending: true }) => {
        if (!options.ascending) descending = key
        return query
      },
      insert: (data: Row) => { action = 'insert'; write = data; return query },
      update: (data: Row) => { action = 'update'; write = data; return query },
      maybeSingle: async () => {
        const result = execute()
        return { ...result, data: result.data?.[0] ?? null }
      },
      then: (resolve: (result: Reply) => void) => resolve(execute()),
    }
    return query
  })

  return {
    rows,
    failCatalogue: (fail: boolean) => { failCatalogue = fail },
    failCompletion: (fail: boolean) => { failCompletion = fail },
  }
}

beforeEach(() => {
  vi.resetAllMocks()
  fake.rpc.mockResolvedValue({ data: trackIds.map((track_id) => ({ track_id })), error: null })
  fake.create.mockResolvedValue('spotify-playlist')
  fake.add.mockResolvedValue({ addedCount: 0, events: [] })
  fake.read.mockResolvedValue([])
})

describe('automatic Spotify playlists', () => {
  it('reports zero accepted tracks when Spotify leaves all 50 out', async () => {
    const db = database()
    const result = await runAutoPlaylists(undefined, now)
    expect(result.successful).toBe(0)
    expect(result.results[0]).toMatchObject({ trackCount: 0, donem: '2024-02' })
    expect(db.rows.auto_playlist_runs).toEqual([expect.objectContaining({ track_count: 0 })])
  })

  it('records partial counts and completes only once the same playlist matches the ranking', async () => {
    const db = database()
    fake.read.mockResolvedValueOnce(spotifyIds.slice(0, 27))
    const partial = await runAutoPlaylists(undefined, now)
    expect(partial.results[0]).toMatchObject({ status: 'partial', trackCount: 27 })
    expect(db.rows.auto_playlist_runs[0]).toMatchObject({ status: 'partial', track_count: 27 })
    fake.read.mockResolvedValue(spotifyIds)
    const completed = await runAutoPlaylists(undefined, now)
    expect(completed.results[0]).toMatchObject({ status: 'completed', trackCount: 50 })
    expect(fake.replace).toHaveBeenCalledExactlyOnceWith(rule.user_id, 'spotify-playlist', spotifyIds)
    expect(fake.create).toHaveBeenCalledTimes(1)
  })

  it('distinguishes a quiet month from unresolved listens and catalogue read errors', async () => {
    const db = database()
    db.failCatalogue(true)
    expect((await runAutoPlaylists(undefined, now)).results[0].error).toContain('catalogue offline')
    db.failCatalogue(false)
    db.rows.tracks[0].spotify_id = null
    expect((await runAutoPlaylists(undefined, now)).results[0].error).toContain('catalogue matches')
    fake.rpc.mockResolvedValue({ data: [], error: null })
    expect((await runAutoPlaylists(undefined, now)).results[0].status).toBe('failed')
    db.rows.play_events = [{ id: 'next-month', user_id: rule.user_id, played_at: '2024-03-01T00:00:00.000Z', incognito_mode: false }]
    expect((await runAutoPlaylists(undefined, now)).results[0]).toMatchObject({ status: 'empty', trackCount: 0 })
    expect(db.rows.auto_playlist_runs).toEqual([expect.objectContaining({ status: 'completed', track_count: 0 })])
    expect(fake.create).not.toHaveBeenCalled()
  })

  it('claims a period once across simultaneous requests', async () => {
    const db = database()
    fake.read.mockResolvedValue(spotifyIds)
    const results = await Promise.all([runAutoPlaylists(undefined, now), runAutoPlaylists(undefined, now)])
    expect(results.flatMap((result) => result.results.map((period) => period.status)).sort()).toEqual(['completed', 'skipped'])
    expect(fake.create).toHaveBeenCalledTimes(1)
    expect(db.rows.auto_playlist_runs).toHaveLength(1)
  })

  it('keeps a newer month pending while another request owns the older month', async () => {
    const db = database()
    const started = Promise.withResolvers<void>()
    const finish = Promise.withResolvers<string>()
    fake.create.mockImplementationOnce(() => { started.resolve(); return finish.promise })
    fake.read.mockResolvedValue(spotifyIds)
    const april = new Date('2024-04-02T00:00:00Z')
    const first = runAutoPlaylists(undefined, april)
    await started.promise
    try {
      const overlap = await runAutoPlaylists(undefined, april)
      expect(overlap.results).toEqual([expect.objectContaining({ donem: '2024-02', status: 'skipped' })])
      expect(db.rows.auto_playlist_runs).toHaveLength(1)
    } finally {
      finish.resolve('spotify-playlist')
      await first
    }
    expect(db.rows.auto_playlist_runs.map((row) => row.donem)).toEqual(['2024-02', '2024-03'])
  })

  it('reconciles a lost create response without issuing another POST', async () => {
    const db = database()
    fake.create.mockRejectedValueOnce(new Error('connection lost'))
    expect((await runAutoPlaylists(undefined, now)).results[0].status).toBe('failed')
    const marker = `Auto-generated by Rosso [${db.rows.auto_playlist_runs[0].id}]`
    fake.find.mockResolvedValueOnce(null).mockResolvedValueOnce('recovered-id')
    expect((await runAutoPlaylists(undefined, now)).results[0].status).toBe('failed')
    fake.read.mockResolvedValue(spotifyIds)
    expect((await runAutoPlaylists(undefined, now)).results[0]).toMatchObject({ status: 'completed', playlistId: 'recovered-id' })
    expect(fake.find).toHaveBeenCalledWith(rule.user_id, marker, undefined)
    expect(fake.create).toHaveBeenCalledTimes(1)
  })

  it('recovers a committed Spotify write when the connection or completion row fails', async () => {
    const db = database()
    fake.replace.mockRejectedValueOnce(new Error('write response lost'))
    expect((await runAutoPlaylists(undefined, now)).results[0].status).toBe('failed')
    expect(db.rows.auto_playlist_runs[0].generated_playlist_id).toBe('spotify-playlist')
    db.failCompletion(true)
    fake.read.mockResolvedValue(spotifyIds)
    expect((await runAutoPlaylists(undefined, now)).results[0]).toMatchObject({ status: 'failed', trackCount: 50 })
    db.failCompletion(false)
    expect((await runAutoPlaylists(undefined, now)).successful).toBe(1)
    expect(fake.create).toHaveBeenCalledTimes(1)
    expect(fake.replace).toHaveBeenCalledTimes(1)
  })

  it('uses only current Spotify candidate keys even with more than 1000 historical rows', async () => {
    const db = database()
    for (let i = 0; i < 1500; i++) {
      db.rows.auto_playlist_runs.push({ id: `old-${i}`, rule_id: rule.id, status: 'completed', platform: 'spotify', donem: '2024-01' })
    }
    db.rows.auto_playlist_runs.push({ id: 'other-platform', rule_id: rule.id, status: 'completed', platform: 'other', donem: '2024-02' })
    db.rows.auto_playlist_runs.push({ id: 'last', rule_id: rule.id, status: 'completed', platform: 'spotify', donem: '2024-02' })
    expect((await runAutoPlaylists(undefined, now)).results).toHaveLength(0)
    expect(fake.create).not.toHaveBeenCalled()
  })

  it('closes a removed playlist without attempting to recreate it', async () => {
    const db = database()
    expect((await runAutoPlaylists(undefined, now)).results[0].status).toBe('failed')
    fake.read.mockRejectedValueOnce(new SpotifyPlaylistRemoved('Playlist removed from Spotify'))
    expect((await runAutoPlaylists(undefined, now)).results[0].status).toBe('skipped')
    expect((await runAutoPlaylists(undefined, now)).results).toHaveLength(0)
    expect(db.rows.auto_playlist_runs[0]).toMatchObject({ status: 'completed', generated_playlist_id: 'spotify-playlist' })
    expect(fake.create).toHaveBeenCalledTimes(1)
  })

  it('returns work to the next invocation when the deadline expires', async () => {
    database()
    const deferred = await runAutoPlaylists(Date.now() - 1, now)
    expect(deferred).toMatchObject({ deadlineReached: true, results: [] })
    expect(fake.create).not.toHaveBeenCalled()
    fake.read.mockResolvedValue(spotifyIds)
    expect((await runAutoPlaylists(undefined, now)).successful).toBe(1)
    expect(fake.rpc).toHaveBeenCalledWith('get_top_tracks_for_rule', expect.objectContaining({
      p_from: '2024-02-01T00:00:00.000Z', p_to: '2024-03-01T00:00:00.000Z',
    }))
  })
})
