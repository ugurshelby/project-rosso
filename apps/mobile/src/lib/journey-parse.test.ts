import { describe, expect, it } from 'vitest'
import { mapJourneyArc, mapJourneyPkgYear, parseJourneyYearsPackage, findJourneyBreakpointPair } from './journey-parse'

describe('mapJourneyPkgYear', () => {
  it('tür hero sade kalır', () => {
    const y = mapJourneyPkgYear({
      year: 2023,
      play_count: 1000,
      total_minutes: 500,
      track_count: 100,
      artist_count: 50,
      new_artist_count: 20,
      discovery_rate: 0.55,
      loyalty: 3,
      genre_label: 'Hip-Hop',
      genre_variety: 12,
      dominant_share: 0.4,
      genre_breakdown: [],
      is_breakpoint: false,
      top_track_title: 'Test',
      top_track_artist: 'Artist',
      top_track_plays: 10,
    })
    expect(y.genreLabel).toBe('Hip-Hop')
    expect(y.topTrack?.title).toBe('Test')
  })
})

describe('parseJourneyYearsPackage', () => {
  it('boş satırda null döner', () => {
    expect(parseJourneyYearsPackage([])).toBeNull()
  })

  it('kapakları yıl anahtarıyla gruplar', () => {
    const pkg = parseJourneyYearsPackage([
      {
        year: 2024,
        generated_at: '2026-01-01T00:00:00Z',
        payload: {
          year: 2024,
          play_count: 100,
          total_minutes: 50,
          track_count: 10,
          artist_count: 5,
          new_artist_count: 2,
          discovery_rate: 0.3,
          loyalty: 1,
          genre_label: 'Pop',
          genre_variety: 3,
          dominant_share: 0.5,
          genre_breakdown: [],
          is_breakpoint: false,
          top_track_title: null,
          top_track_artist: null,
          top_track_plays: null,
          covers: [
            {
              track_id: 't1',
              title: 'Song',
              artist: 'A',
              spotify_id: null,
              image_url: 'https://img/1.webp',
              plays: 5,
            },
          ],
        },
      },
    ])
    expect(pkg?.years[0]?.year).toBe(2024)
    expect(pkg?.covers[2024]?.[0]?.imageUrl).toBe('https://img/1.webp')
  })
})

describe('mapJourneyArc', () => {
  it('eksik first/last ile null döner', () => {
    expect(mapJourneyArc({})).toBeNull()
  })

  it('araba satırını yalnız sessions > 0 ise taşır', () => {
    const arc = mapJourneyArc({
      first_track: { title: 'A', artist: 'B', played_at: '2020' },
      last_track: { title: 'C', artist: 'D', played_at: '2026' },
      eras: [],
      car: { sessions: 0, hours: 1 },
    })
    expect(arc?.car).toBeNull()
  })
})

describe('findJourneyBreakpointPair', () => {
  const base = {
    playCount: 0,
    totalMinutes: 0,
    trackCount: 0,
    artistCount: 0,
    newArtistCount: 0,
    discoveryRate: 0,
    loyalty: 0,
    genreLabel: '',
    genreVariety: 0,
    dominantShare: 0,
    genreBreakdown: [],
    isBreakpoint: false,
    topTrack: null,
  }

  it('kırılma yoksa null döner', () => {
    expect(
      findJourneyBreakpointPair([
        { ...base, year: 2022 },
        { ...base, year: 2023 },
      ]),
    ).toEqual({ breakpointYear: null, prevOfBreak: null })
  })

  it('kırılma yılı ve önceki yılı bulur', () => {
    const pair = findJourneyBreakpointPair([
      { ...base, year: 2022, genreLabel: 'Rock' },
      { ...base, year: 2023, genreLabel: 'Hip-Hop', isBreakpoint: true },
    ])
    expect(pair.breakpointYear?.year).toBe(2023)
    expect(pair.prevOfBreak?.year).toBe(2022)
  })
})
