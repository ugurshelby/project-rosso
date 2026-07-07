import { describe, it, expect, vi, beforeEach } from 'vitest'

// ---------------------------------------------------------------------------
// Mock Supabase server client
// ---------------------------------------------------------------------------

type MockRow = Record<string, unknown>

let mockSelectData: MockRow[] | null = null
let mockSelectError: { message: string } | null = null
let mockSingleData: MockRow | null = null

// Fluent builder stub.
// identity.ts sayfalama için .range(offset, end) kullanır: ilk çağrıda tüm veri
// döner, ikinci çağrıda boş döner → döngü durur (data.length < PAGE_SIZE).
function makeMockQueryBuilder(
  data: MockRow[] | null,
  error: { message: string } | null
) {
  let rangeCallCount = 0
  const builder = {
    select: (..._args: unknown[]) => builder,
    eq: (..._args: unknown[]) => builder,
    not: (..._args: unknown[]) => builder,
    lte: (..._args: unknown[]) => builder,
    gte: (..._args: unknown[]) => builder,
    range: (..._args: unknown[]) => {
      // İlk sayfa: veriyi döndür; sonraki sayfalar: boş (döngü durur)
      const pageData = rangeCallCount === 0 ? data : []
      rangeCallCount += 1
      return Promise.resolve({ data: pageData, error })
    },
    maybeSingle: () =>
      Promise.resolve({ data: mockSingleData, error: null }),
    then: (
      resolve: (v: {
        data: MockRow[] | null
        error: { message: string } | null
      }) => unknown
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
  getChronotype,
  getLoyalArtists,
  getGenreDistribution,
  getEraShift,
} from './identity'

beforeEach(() => {
  mockSelectData = null
  mockSelectError = null
  mockSingleData = null
  fromMock.mockImplementation(() =>
    makeMockQueryBuilder(mockSelectData, mockSelectError)
  )
})

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// Yeni şema: sanatçı tracks.artists[0]'da, genre tracks.genres'te (raw_artist_name kaldırıldı).
// Geriye dönük test ergonomisi: helper raw_artist_name'i tracks.artists'e map eder,
// ve verilen tracks.genres ile birleştirir.
function makePlayEvent(overrides: Partial<MockRow> = {}): MockRow {
  const { raw_artist_name, tracks, ...rest } = overrides as {
    raw_artist_name?: string
    tracks?: { artists?: string[]; genres?: string[] | null } | null
  } & MockRow

  const artist = raw_artist_name ?? 'Artist X'
  const mergedTracks = {
    artists: tracks?.artists ?? [artist],
    genres: tracks?.genres ?? null,
  }

  return {
    ms_played: 200_000,
    played_at: '2024-03-15T23:30:00Z',
    track_id: 'track-1',
    tracks: mergedTracks,
    ...rest,
  }
}

// ---------------------------------------------------------------------------
// getChronotype
// ---------------------------------------------------------------------------

describe('getChronotype', () => {
  it('returns correct label "Gece Dinleyicisi" when peak is at hour 23', async () => {
    // Saat Europe/Istanbul (UTC+3): İstanbul 23:00 = 20:30Z → peak 23 → Gece
    mockSelectData = Array.from({ length: 25 }, () =>
      makePlayEvent({ played_at: '2024-03-15T20:30:00Z' })
    )
    fromMock.mockImplementation(() =>
      makeMockQueryBuilder(mockSelectData, null)
    )

    const result = await getChronotype('user-1')

    expect(result.available).toBe(true)
    expect(result.label).toBe('Gece Dinleyicisi')
    expect(result.peakHour).toBe(23)
    expect(result.peakHourLabel).toBe('23:00')
  })

  it('returns correct label "Sabah Dinleyicisi" when peak is at hour 8', async () => {
    // İstanbul 08:00 = 05:00Z (UTC+3).
    mockSelectData = Array.from({ length: 25 }, () =>
      makePlayEvent({ played_at: '2024-03-15T05:00:00Z' })
    )
    fromMock.mockImplementation(() =>
      makeMockQueryBuilder(mockSelectData, null)
    )

    const result = await getChronotype('user-1')

    expect(result.available).toBe(true)
    expect(result.label).toBe('Sabah Dinleyicisi')
  })

  it('returns correct label "Öğle Dinleyicisi" when peak is at hour 13', async () => {
    // İstanbul 13:00 = 10:00Z (UTC+3).
    mockSelectData = Array.from({ length: 25 }, () =>
      makePlayEvent({ played_at: '2024-03-15T10:00:00Z' })
    )
    fromMock.mockImplementation(() =>
      makeMockQueryBuilder(mockSelectData, null)
    )

    const result = await getChronotype('user-1')

    expect(result.available).toBe(true)
    expect(result.label).toBe('Öğle Dinleyicisi')
  })

  it('returns correct label "Akşam Dinleyicisi" when peak is at hour 19', async () => {
    // İstanbul 19:00 = 16:00Z (UTC+3).
    mockSelectData = Array.from({ length: 25 }, () =>
      makePlayEvent({ played_at: '2024-03-15T16:00:00Z' })
    )
    fromMock.mockImplementation(() =>
      makeMockQueryBuilder(mockSelectData, null)
    )

    const result = await getChronotype('user-1')

    expect(result.available).toBe(true)
    expect(result.label).toBe('Akşam Dinleyicisi')
  })

  it('returns available: false when fewer than 20 plays', async () => {
    mockSelectData = Array.from({ length: 15 }, () =>
      makePlayEvent({ played_at: '2024-03-15T23:30:00Z' })
    )
    fromMock.mockImplementation(() =>
      makeMockQueryBuilder(mockSelectData, null)
    )

    const result = await getChronotype('user-1')

    expect(result.available).toBe(false)
  })

  it('returns available: false when exactly 19 plays (boundary)', async () => {
    mockSelectData = Array.from({ length: 19 }, () =>
      makePlayEvent({ played_at: '2024-03-15T23:30:00Z' })
    )
    fromMock.mockImplementation(() =>
      makeMockQueryBuilder(mockSelectData, null)
    )

    const result = await getChronotype('user-1')

    expect(result.available).toBe(false)
  })

  it('returns available: false on DB error', async () => {
    mockSelectError = { message: 'DB boom' }
    fromMock.mockImplementation(() =>
      makeMockQueryBuilder(null, mockSelectError)
    )

    const result = await getChronotype('user-1')

    expect(result.available).toBe(false)
  })

  it('always returns exactly 24 hourlyData entries when available', async () => {
    // 20 events at hour 14 only — other 23 hours should be 0
    mockSelectData = Array.from({ length: 20 }, () =>
      makePlayEvent({ played_at: '2024-03-15T14:00:00Z' })
    )
    fromMock.mockImplementation(() =>
      makeMockQueryBuilder(mockSelectData, null)
    )

    const result = await getChronotype('user-1')

    expect(result.available).toBe(true)
    expect(result.hourlyData).toHaveLength(24)
  })

  it('hourlyData has 24 entries in order 0–23', async () => {
    mockSelectData = Array.from({ length: 20 }, () =>
      makePlayEvent({ played_at: '2024-03-15T14:00:00Z' })
    )
    fromMock.mockImplementation(() =>
      makeMockQueryBuilder(mockSelectData, null)
    )

    const result = await getChronotype('user-1')

    result.hourlyData.forEach(({ hour }, idx) => {
      expect(hour).toBe(idx)
    })
  })

  it('fills missing hours with 0 play_count', async () => {
    // Saat Europe/Istanbul (UTC+3) ile hesaplanır: 11:00Z → İstanbul 14:00.
    mockSelectData = Array.from({ length: 20 }, () =>
      makePlayEvent({ played_at: '2024-03-15T11:00:00Z' })
    )
    fromMock.mockImplementation(() =>
      makeMockQueryBuilder(mockSelectData, null)
    )

    const result = await getChronotype('user-1')

    const hour0 = result.hourlyData.find((h) => h.hour === 0)
    expect(hour0?.play_count).toBe(0)

    const hour14 = result.hourlyData.find((h) => h.hour === 14)
    expect(hour14?.play_count).toBe(20)
  })

  it('peak hour at boundary 22 → Gece Dinleyicisi', async () => {
    // İstanbul 22:00 = 19:00Z (UTC+3).
    mockSelectData = Array.from({ length: 20 }, () =>
      makePlayEvent({ played_at: '2024-03-15T19:00:00Z' })
    )
    fromMock.mockImplementation(() =>
      makeMockQueryBuilder(mockSelectData, null)
    )

    const result = await getChronotype('user-1')

    expect(result.label).toBe('Gece Dinleyicisi')
  })

  it('peak hour at boundary 5 → Gece Dinleyicisi', async () => {
    // İstanbul 05:00 = 02:00Z (UTC+3).
    mockSelectData = Array.from({ length: 20 }, () =>
      makePlayEvent({ played_at: '2024-03-15T02:00:00Z' })
    )
    fromMock.mockImplementation(() =>
      makeMockQueryBuilder(mockSelectData, null)
    )

    const result = await getChronotype('user-1')

    expect(result.label).toBe('Gece Dinleyicisi')
  })
})

// ---------------------------------------------------------------------------
// getLoyalArtists
// ---------------------------------------------------------------------------

describe('getLoyalArtists', () => {
  it('filters out artists with only 1 year of data', async () => {
    mockSelectData = [
      // Artist X: only 2023 → should be filtered out
      makePlayEvent({ raw_artist_name: 'Artist X', played_at: '2023-01-01T00:00:00Z' }),
      makePlayEvent({ raw_artist_name: 'Artist X', played_at: '2023-06-01T00:00:00Z' }),
      makePlayEvent({ raw_artist_name: 'Artist X', played_at: '2023-12-01T00:00:00Z' }),
      // Artist Y: 2022 and 2023 → loyal
      makePlayEvent({ raw_artist_name: 'Artist Y', played_at: '2022-01-01T00:00:00Z' }),
      makePlayEvent({ raw_artist_name: 'Artist Y', played_at: '2023-01-01T00:00:00Z' }),
    ]
    fromMock.mockImplementation(() =>
      makeMockQueryBuilder(mockSelectData, null)
    )

    const result = await getLoyalArtists('user-1')

    const names = result.map((a) => a.artist_name)
    expect(names).not.toContain('Artist X')
    expect(names).toContain('Artist Y')
  })

  it('sets years_active as range when min !== max', async () => {
    mockSelectData = [
      makePlayEvent({ raw_artist_name: 'Artist Y', played_at: '2021-01-01T00:00:00Z' }),
      makePlayEvent({ raw_artist_name: 'Artist Y', played_at: '2022-01-01T00:00:00Z' }),
      makePlayEvent({ raw_artist_name: 'Artist Y', played_at: '2023-01-01T00:00:00Z' }),
    ]
    fromMock.mockImplementation(() =>
      makeMockQueryBuilder(mockSelectData, null)
    )

    const result = await getLoyalArtists('user-1')

    expect(result[0].years_active).toBe('2021–2023')
  })

  it('sorts by play_count descending', async () => {
    mockSelectData = [
      makePlayEvent({ raw_artist_name: 'Artist A', played_at: '2022-01-01T00:00:00Z' }),
      makePlayEvent({ raw_artist_name: 'Artist A', played_at: '2023-01-01T00:00:00Z' }),
      makePlayEvent({ raw_artist_name: 'Artist B', played_at: '2022-01-01T00:00:00Z' }),
      makePlayEvent({ raw_artist_name: 'Artist B', played_at: '2022-06-01T00:00:00Z' }),
      makePlayEvent({ raw_artist_name: 'Artist B', played_at: '2023-01-01T00:00:00Z' }),
    ]
    fromMock.mockImplementation(() =>
      makeMockQueryBuilder(mockSelectData, null)
    )

    const result = await getLoyalArtists('user-1')

    expect(result[0].artist_name).toBe('Artist B')
    expect(result[0].play_count).toBe(3)
  })

  it('ranks by loyalty (distinct years) over raw play_count', async () => {
    // Loyal: az dinleme ama 3 farklı yıl. Popular: çok dinleme ama 2 yıl.
    // Sadakat listesi "en çok dinlenen"den farklı olmalı → Loyal önce gelir.
    mockSelectData = [
      makePlayEvent({ raw_artist_name: 'Loyal', played_at: '2021-01-01T00:00:00Z' }),
      makePlayEvent({ raw_artist_name: 'Loyal', played_at: '2022-01-01T00:00:00Z' }),
      makePlayEvent({ raw_artist_name: 'Loyal', played_at: '2023-01-01T00:00:00Z' }),
      // Popular: 2 yıl, çok daha fazla dinleme
      makePlayEvent({ raw_artist_name: 'Popular', played_at: '2022-01-01T00:00:00Z' }),
      makePlayEvent({ raw_artist_name: 'Popular', played_at: '2022-02-01T00:00:00Z' }),
      makePlayEvent({ raw_artist_name: 'Popular', played_at: '2022-03-01T00:00:00Z' }),
      makePlayEvent({ raw_artist_name: 'Popular', played_at: '2023-01-01T00:00:00Z' }),
    ]
    fromMock.mockImplementation(() =>
      makeMockQueryBuilder(mockSelectData, null)
    )

    const result = await getLoyalArtists('user-1')

    // Loyal: 3 yıl × log10(4)=0.60 → 1.81; Popular: 2 yıl × log10(5)=0.70 → 1.40
    expect(result[0].artist_name).toBe('Loyal')
    expect(result[0].distinct_years).toBe(3)
  })

  it('returns empty array on DB error', async () => {
    mockSelectError = { message: 'DB boom' }
    fromMock.mockImplementation(() =>
      makeMockQueryBuilder(null, mockSelectError)
    )

    const result = await getLoyalArtists('user-1')
    expect(result).toEqual([])
  })

  it('respects limit parameter', async () => {
    // 4 loyal artists (each across 2 years)
    mockSelectData = [
      makePlayEvent({ raw_artist_name: 'A1', played_at: '2022-01-01T00:00:00Z' }),
      makePlayEvent({ raw_artist_name: 'A1', played_at: '2023-01-01T00:00:00Z' }),
      makePlayEvent({ raw_artist_name: 'A2', played_at: '2022-01-01T00:00:00Z' }),
      makePlayEvent({ raw_artist_name: 'A2', played_at: '2023-01-01T00:00:00Z' }),
      makePlayEvent({ raw_artist_name: 'A3', played_at: '2022-01-01T00:00:00Z' }),
      makePlayEvent({ raw_artist_name: 'A3', played_at: '2023-01-01T00:00:00Z' }),
    ]
    fromMock.mockImplementation(() =>
      makeMockQueryBuilder(mockSelectData, null)
    )

    const result = await getLoyalArtists('user-1', 2)
    expect(result.length).toBeLessThanOrEqual(2)
  })
})

// ---------------------------------------------------------------------------
// getGenreDistribution
// ---------------------------------------------------------------------------

describe('getGenreDistribution', () => {
  it('returns available: false when fewer than 10 plays', async () => {
    mockSelectData = Array.from({ length: 9 }, () =>
      makePlayEvent({ track_id: 'track-1', tracks: { genres: ['pop'] } })
    )
    fromMock.mockImplementation(() =>
      makeMockQueryBuilder(mockSelectData, null)
    )

    const result = await getGenreDistribution('user-1')

    expect(result.available).toBe(false)
  })

  it('returns available: false on DB error', async () => {
    mockSelectError = { message: 'error' }
    fromMock.mockImplementation(() =>
      makeMockQueryBuilder(null, mockSelectError)
    )

    const result = await getGenreDistribution('user-1')

    expect(result.available).toBe(false)
  })

  it('computes genre percentages from track genres', async () => {
    // 10 rows, each with genres: 8 pop, 2 rock
    mockSelectData = [
      ...Array.from({ length: 8 }, () =>
        makePlayEvent({ tracks: { genres: ['pop'] } })
      ),
      ...Array.from({ length: 2 }, () =>
        makePlayEvent({ tracks: { genres: ['rock'] } })
      ),
    ]
    fromMock.mockImplementation(() =>
      makeMockQueryBuilder(mockSelectData, null)
    )

    const result = await getGenreDistribution('user-1')

    expect(result.available).toBe(true)
    const popEntry = result.genres.find((g) => g.genre === 'pop')
    const rockEntry = result.genres.find((g) => g.genre === 'rock')
    expect(popEntry).toBeDefined()
    expect(rockEntry).toBeDefined()
    expect(popEntry!.percentage).toBe(80)
    expect(rockEntry!.percentage).toBe(20)
  })

  it('returns at most 6 genres', async () => {
    // 10 rows each with a different genre → should cap at 6
    const genres = ['pop', 'rock', 'jazz', 'classical', 'hip-hop', 'r&b', 'country', 'metal']
    mockSelectData = genres.slice(0, 10).flatMap((genre, i) =>
      i < 8
        ? [makePlayEvent({ tracks: { genres: [genre] } })]
        : []
    )
    // Ensure at least 10 events with 8 genres
    mockSelectData = [
      makePlayEvent({ tracks: { genres: ['pop'] } }),
      makePlayEvent({ tracks: { genres: ['rock'] } }),
      makePlayEvent({ tracks: { genres: ['jazz'] } }),
      makePlayEvent({ tracks: { genres: ['classical'] } }),
      makePlayEvent({ tracks: { genres: ['hip-hop'] } }),
      makePlayEvent({ tracks: { genres: ['r&b'] } }),
      makePlayEvent({ tracks: { genres: ['country'] } }),
      makePlayEvent({ tracks: { genres: ['metal'] } }),
      makePlayEvent({ tracks: { genres: ['pop'] } }),
      makePlayEvent({ tracks: { genres: ['rock'] } }),
    ]
    fromMock.mockImplementation(() =>
      makeMockQueryBuilder(mockSelectData, null)
    )

    const result = await getGenreDistribution('user-1')

    expect(result.available).toBe(true)
    expect(result.genres.length).toBeLessThanOrEqual(6)
  })
})

// ---------------------------------------------------------------------------
// getEraShift
// ---------------------------------------------------------------------------

describe('getEraShift', () => {
  it('returns available: false when fewer than 2 distinct years', async () => {
    mockSelectData = Array.from({ length: 10 }, () =>
      makePlayEvent({
        raw_artist_name: 'Artist X',
        played_at: '2023-01-01T00:00:00Z',
      })
    )
    fromMock.mockImplementation(() =>
      makeMockQueryBuilder(mockSelectData, null)
    )

    const result = await getEraShift('user-1')

    expect(result.available).toBe(false)
  })

  it('returns years sorted ascending', async () => {
    mockSelectData = [
      makePlayEvent({ raw_artist_name: 'Artist A', played_at: '2023-01-01T00:00:00Z' }),
      makePlayEvent({ raw_artist_name: 'Artist A', played_at: '2023-06-01T00:00:00Z' }),
      makePlayEvent({ raw_artist_name: 'Artist B', played_at: '2022-01-01T00:00:00Z' }),
    ]
    fromMock.mockImplementation(() =>
      makeMockQueryBuilder(mockSelectData, null)
    )

    const result = await getEraShift('user-1')

    expect(result.available).toBe(true)
    expect(result.years[0].year).toBe(2022)
    expect(result.years[1].year).toBe(2023)
  })

  it('returns available: false on DB error', async () => {
    mockSelectError = { message: 'DB boom' }
    fromMock.mockImplementation(() =>
      makeMockQueryBuilder(null, mockSelectError)
    )

    const result = await getEraShift('user-1')

    expect(result.available).toBe(false)
  })

  it('returns correct top_artist per year', async () => {
    mockSelectData = [
      // 2022: Artist B appears twice, Artist A once → Artist B is top
      makePlayEvent({ raw_artist_name: 'Artist A', played_at: '2022-01-01T00:00:00Z' }),
      makePlayEvent({ raw_artist_name: 'Artist B', played_at: '2022-06-01T00:00:00Z' }),
      makePlayEvent({ raw_artist_name: 'Artist B', played_at: '2022-09-01T00:00:00Z' }),
      // 2023: Artist A appears twice → Artist A is top
      makePlayEvent({ raw_artist_name: 'Artist A', played_at: '2023-01-01T00:00:00Z' }),
      makePlayEvent({ raw_artist_name: 'Artist A', played_at: '2023-06-01T00:00:00Z' }),
    ]
    fromMock.mockImplementation(() =>
      makeMockQueryBuilder(mockSelectData, null)
    )

    const result = await getEraShift('user-1')

    expect(result.available).toBe(true)
    const year2022 = result.years.find((y) => y.year === 2022)
    const year2023 = result.years.find((y) => y.year === 2023)
    expect(year2022?.top_artist).toBe('Artist B')
    expect(year2023?.top_artist).toBe('Artist A')
  })
})
