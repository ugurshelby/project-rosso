import { describe, it, expect, vi, beforeEach } from 'vitest'

// ---------------------------------------------------------------------------
// Mock Supabase server client
// ---------------------------------------------------------------------------

type MockRow = Record<string, unknown>

// Each test configures mockSelectData / mockSelectError before calling the fn.
let mockSelectData: MockRow[] | null = null
let mockSelectError: { message: string } | null = null

// Recorded filter calls for spy tests
let recordedEqCalls: Array<[unknown, unknown]> = []
let recordedGteCalls: Array<{ col: unknown; val: unknown }> = []

// Fluent builder stub — every chained call returns `this`, terminal call is `await`.
// eq/gte accept rest args so spy variants can record without signature mismatch.
function makeMockQueryBuilder(data: MockRow[] | null, error: { message: string } | null) {
  const builder = {
    select: (..._args: unknown[]) => builder,
    eq: (...args: unknown[]) => {
      recordedEqCalls.push([args[0], args[1]])
      return builder
    },
    gte: (...args: unknown[]) => {
      recordedGteCalls.push({ col: args[0], val: args[1] })
      return builder
    },
    lte: (..._args: unknown[]) => builder,
    then: (
      resolve: (v: { data: MockRow[] | null; error: { message: string } | null }) => unknown
    ) => Promise.resolve(resolve({ data, error })),
  }
  return builder
}

const fromMock = vi.fn(() => makeMockQueryBuilder(mockSelectData, mockSelectError))

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    from: fromMock,
  })),
}))

// ---------------------------------------------------------------------------
// Import after mock is set up
// ---------------------------------------------------------------------------

import {
  getTopTracks,
  getTotalListeningTime,
  getHourlyPattern,
  getPlatformBreakdown,
  getMostSkippedTracks,
  getTopArtists,
  getObsessionTracks,
  getDateRange,
  type Period,
} from './engine'

beforeEach(() => {
  mockSelectData = null
  mockSelectError = null
  recordedEqCalls = []
  recordedGteCalls = []
  fromMock.mockImplementation(() =>
    makeMockQueryBuilder(mockSelectData, mockSelectError)
  )
})

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makePlayEvent(overrides: Partial<MockRow> = {}): MockRow {
  return {
    track_id: 'track-1',
    raw_track_name: 'Song A',
    raw_artist_name: 'Artist X',
    ms_played: 200_000,
    skipped: false,
    played_at: '2024-03-15T14:30:00Z',
    source: 'spotify',
    ...overrides,
  }
}

// ---------------------------------------------------------------------------
// getDateRange
// ---------------------------------------------------------------------------

describe('getDateRange', () => {
  it('alltime returns null from', () => {
    const range = getDateRange('alltime')
    expect(range.from).toBeNull()
  })

  it('week returns from ~7 days ago', () => {
    const range = getDateRange('week')
    const diff = (range.to.getTime() - (range.from as Date).getTime()) / (1000 * 60 * 60 * 24)
    expect(diff).toBeCloseTo(7, 0)
  })
})

// ---------------------------------------------------------------------------
// getTopTracks
// ---------------------------------------------------------------------------

describe('getTopTracks', () => {
  it('returns correct shape with mock data', async () => {
    mockSelectData = [
      makePlayEvent({ raw_track_name: 'Song A', raw_artist_name: 'Artist X' }),
      makePlayEvent({ raw_track_name: 'Song A', raw_artist_name: 'Artist X' }),
      makePlayEvent({ raw_track_name: 'Song B', raw_artist_name: 'Artist Y' }),
    ]
    fromMock.mockImplementation(() => makeMockQueryBuilder(mockSelectData, null))

    const result = await getTopTracks('user-1', 'month', 5)

    expect(result).toHaveLength(2)
    expect(result[0].raw_track_name).toBe('Song A')
    expect(result[0].play_count).toBe(2)
    expect(result[1].raw_track_name).toBe('Song B')
    expect(result[1].play_count).toBe(1)
    // Shape check
    expect(result[0]).toMatchObject({
      track_id: expect.anything(),
      raw_track_name: expect.any(String),
      raw_artist_name: expect.any(String),
      play_count: expect.any(Number),
      total_ms: expect.any(Number),
      skip_count: expect.any(Number),
    })
  })

  it('returns empty array on DB error (graceful degradation)', async () => {
    mockSelectError = { message: 'DB boom' }
    fromMock.mockImplementation(() => makeMockQueryBuilder(null, mockSelectError))

    const result = await getTopTracks('user-1', 'week', 5)
    expect(result).toEqual([])
  })

  it('skip_count counts skipped events correctly', async () => {
    mockSelectData = [
      makePlayEvent({ raw_track_name: 'Song A', raw_artist_name: 'Artist X', skipped: true }),
      makePlayEvent({ raw_track_name: 'Song A', raw_artist_name: 'Artist X', skipped: false }),
    ]
    fromMock.mockImplementation(() => makeMockQueryBuilder(mockSelectData, null))

    const result = await getTopTracks('user-1', 'month', 5)
    expect(result[0].skip_count).toBe(1)
    expect(result[0].play_count).toBe(2)
  })

  it('applies limit correctly', async () => {
    mockSelectData = Array.from({ length: 10 }, (_, i) =>
      makePlayEvent({ raw_track_name: `Song ${i}`, raw_artist_name: 'Artist' })
    )
    fromMock.mockImplementation(() => makeMockQueryBuilder(mockSelectData, null))

    const result = await getTopTracks('user-1', 'month', 3)
    expect(result.length).toBeLessThanOrEqual(3)
  })
})

// ---------------------------------------------------------------------------
// getTotalListeningTime
// ---------------------------------------------------------------------------

describe('getTotalListeningTime', () => {
  it('returns zero values when no data (not throws)', async () => {
    mockSelectData = []
    fromMock.mockImplementation(() => makeMockQueryBuilder(mockSelectData, null))

    const result = await getTotalListeningTime('user-1', 'month')
    expect(result).toEqual({
      total_ms: 0,
      total_tracks: 0,
      total_artists: 0,
      total_playlists: 0,
    })
  })

  it('returns zero values on DB error', async () => {
    mockSelectError = { message: 'error' }
    fromMock.mockImplementation(() => makeMockQueryBuilder(null, mockSelectError))

    const result = await getTotalListeningTime('user-1', 'month')
    expect(result.total_ms).toBe(0)
    expect(result.total_tracks).toBe(0)
  })

  it('sums ms_played and counts distinct tracks', async () => {
    mockSelectData = [
      makePlayEvent({ track_id: 'track-1', raw_artist_name: 'Artist X', ms_played: 100_000 }),
      makePlayEvent({ track_id: 'track-1', raw_artist_name: 'Artist X', ms_played: 200_000 }),
      makePlayEvent({ track_id: 'track-2', raw_artist_name: 'Artist Y', ms_played: 150_000 }),
    ]
    fromMock.mockImplementation(() => makeMockQueryBuilder(mockSelectData, null))

    const result = await getTotalListeningTime('user-1', 'alltime')
    expect(result.total_ms).toBe(450_000)
    expect(result.total_tracks).toBe(2) // distinct track_ids
    expect(result.total_artists).toBe(2)
  })
})

// ---------------------------------------------------------------------------
// getHourlyPattern — always 24 entries
// ---------------------------------------------------------------------------

describe('getHourlyPattern', () => {
  it('always returns exactly 24 entries', async () => {
    mockSelectData = [
      makePlayEvent({ played_at: '2024-03-15T14:30:00Z' }),
      makePlayEvent({ played_at: '2024-03-15T14:45:00Z' }),
    ]
    fromMock.mockImplementation(() => makeMockQueryBuilder(mockSelectData, null))

    const result = await getHourlyPattern('user-1', 'month')
    expect(result).toHaveLength(24)
  })

  it('fills missing hours with 0', async () => {
    // Only one event at hour 14
    mockSelectData = [makePlayEvent({ played_at: '2024-03-15T14:30:00Z' })]
    fromMock.mockImplementation(() => makeMockQueryBuilder(mockSelectData, null))

    const result = await getHourlyPattern('user-1', 'month')
    expect(result).toHaveLength(24)

    const hour0 = result.find((r) => r.hour === 0)
    expect(hour0?.play_count).toBe(0)
    expect(hour0?.total_ms).toBe(0)

    const hour14 = result.find((r) => r.hour === 14)
    expect(hour14?.play_count).toBe(1)
  })

  it('returns 24 empty entries on DB error', async () => {
    mockSelectError = { message: 'DB error' }
    fromMock.mockImplementation(() => makeMockQueryBuilder(null, mockSelectError))

    const result = await getHourlyPattern('user-1', 'week')
    expect(result).toHaveLength(24)
    expect(result.every((r) => r.play_count === 0)).toBe(true)
  })

  it('hours are ordered 0-23', async () => {
    mockSelectData = []
    fromMock.mockImplementation(() => makeMockQueryBuilder(mockSelectData, null))

    const result = await getHourlyPattern('user-1', 'month')
    result.forEach((r, i) => expect(r.hour).toBe(i))
  })
})

// ---------------------------------------------------------------------------
// getPlatformBreakdown
// ---------------------------------------------------------------------------

describe('getPlatformBreakdown', () => {
  it('computes percentages correctly (sum to 100)', async () => {
    mockSelectData = [
      makePlayEvent({ source: 'spotify' }),
      makePlayEvent({ source: 'spotify' }),
      makePlayEvent({ source: 'spotify' }),
      makePlayEvent({ source: 'youtube' }),
    ]
    fromMock.mockImplementation(() => makeMockQueryBuilder(mockSelectData, null))

    const result = await getPlatformBreakdown('user-1', 'month')

    const spotifyEntry = result.find((r) => r.source === 'spotify')
    const youtubeEntry = result.find((r) => r.source === 'youtube')

    expect(spotifyEntry?.play_count).toBe(3)
    expect(spotifyEntry?.percentage).toBe(75)
    expect(youtubeEntry?.play_count).toBe(1)
    expect(youtubeEntry?.percentage).toBe(25)

    const totalPct = result.reduce((sum, r) => sum + r.percentage, 0)
    expect(totalPct).toBeCloseTo(100, 0)
  })

  it('returns empty array when no data', async () => {
    mockSelectData = []
    fromMock.mockImplementation(() => makeMockQueryBuilder(mockSelectData, null))

    const result = await getPlatformBreakdown('user-1', 'month')
    expect(result).toEqual([])
  })

  it('returns empty array on DB error', async () => {
    mockSelectError = { message: 'error' }
    fromMock.mockImplementation(() => makeMockQueryBuilder(null, mockSelectError))

    const result = await getPlatformBreakdown('user-1', 'week')
    expect(result).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// Incognito filter — the query must filter out incognito events
// recordedEqCalls is populated by the shared makeMockQueryBuilder eq handler.
// ---------------------------------------------------------------------------

describe('incognito filter', () => {
  it('getTopTracks applies incognito_mode=false filter', async () => {
    mockSelectData = []

    await getTopTracks('user-1', 'month', 5)

    const incognitoFilter = recordedEqCalls.find(
      ([col, val]) => col === 'incognito_mode' && val === false
    )
    expect(incognitoFilter).toBeDefined()
  })

  it('content_type=music filter is applied', async () => {
    mockSelectData = []

    await getTotalListeningTime('user-1', 'week')

    const musicFilter = recordedEqCalls.find(
      ([col, val]) => col === 'content_type' && val === 'music'
    )
    expect(musicFilter).toBeDefined()
  })
})

// ---------------------------------------------------------------------------
// getMostSkippedTracks
// ---------------------------------------------------------------------------

describe('getMostSkippedTracks', () => {
  it('returns tracks ordered by skip_count', async () => {
    mockSelectData = [
      makePlayEvent({ raw_track_name: 'Song A', raw_artist_name: 'A', skipped: true }),
      makePlayEvent({ raw_track_name: 'Song A', raw_artist_name: 'A', skipped: true }),
      makePlayEvent({ raw_track_name: 'Song B', raw_artist_name: 'B', skipped: true }),
    ]
    fromMock.mockImplementation(() => makeMockQueryBuilder(mockSelectData, null))

    const result = await getMostSkippedTracks('user-1', 'month', 5)
    // Song A has 2 skips, Song B has 1
    expect(result[0].raw_track_name).toBe('Song A')
    expect(result[0].skip_count).toBe(2)
  })

  it('returns empty array on error', async () => {
    mockSelectError = { message: 'error' }
    fromMock.mockImplementation(() => makeMockQueryBuilder(null, mockSelectError))

    const result = await getMostSkippedTracks('user-1', 'week', 5)
    expect(result).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// getTopArtists
// ---------------------------------------------------------------------------

describe('getTopArtists', () => {
  it('groups by artist correctly', async () => {
    mockSelectData = [
      makePlayEvent({ raw_artist_name: 'Artist X', ms_played: 100_000 }),
      makePlayEvent({ raw_artist_name: 'Artist X', ms_played: 200_000 }),
      makePlayEvent({ raw_artist_name: 'Artist Y', ms_played: 50_000 }),
    ]
    fromMock.mockImplementation(() => makeMockQueryBuilder(mockSelectData, null))

    const result = await getTopArtists('user-1', 'month', 5)
    expect(result[0].artist_name).toBe('Artist X')
    expect(result[0].play_count).toBe(2)
    expect(result[0].total_ms).toBe(300_000)
  })
})

// ---------------------------------------------------------------------------
// getObsessionTracks
// ---------------------------------------------------------------------------

describe('getObsessionTracks', () => {
  it('only returns tracks with play_count >= 10', async () => {
    // Create 15 events for Song A (10+) and 3 for Song B (<10)
    const songAEvents = Array.from({ length: 15 }, () =>
      makePlayEvent({ raw_track_name: 'Song A', raw_artist_name: 'Artist A' })
    )
    const songBEvents = Array.from({ length: 3 }, () =>
      makePlayEvent({ raw_track_name: 'Song B', raw_artist_name: 'Artist B' })
    )
    mockSelectData = [...songAEvents, ...songBEvents]
    fromMock.mockImplementation(() => makeMockQueryBuilder(mockSelectData, null))

    const result = await getObsessionTracks('user-1', 'month', 5)
    expect(result.every((t) => t.play_count >= 10)).toBe(true)
    expect(result[0].raw_track_name).toBe('Song A')
    expect(result[0].streak_days).toBe(0) // placeholder
  })

  it('returns empty array when no tracks meet threshold', async () => {
    mockSelectData = [makePlayEvent({ raw_track_name: 'Song A', raw_artist_name: 'A' })]
    fromMock.mockImplementation(() => makeMockQueryBuilder(mockSelectData, null))

    const result = await getObsessionTracks('user-1', 'month', 5)
    expect(result).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// Period: alltime — no date range applied (gte not called)
// ---------------------------------------------------------------------------

describe('alltime period', () => {
  it('does not apply gte filter for alltime', async () => {
    mockSelectData = []

    await getTopTracks('user-1', 'alltime', 5)

    // recordedGteCalls is populated by the shared builder; should be empty for alltime
    expect(recordedGteCalls).toHaveLength(0)
  })
})
