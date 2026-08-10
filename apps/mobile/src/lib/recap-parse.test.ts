import { describe, it, expect } from 'vitest'
import {
  formatRecapBigDate,
  formatRecapMonthLabel,
  parseRecapDetail,
} from './recap-parse'

describe('formatRecapBigDate', () => {
  it('UTC ay adı üretir', () => {
    expect(formatRecapBigDate('2025-03-15')).toMatch(/15/)
    expect(formatRecapBigDate('2025-03-15').toLowerCase()).toContain('mart')
  })
})

describe('formatRecapMonthLabel', () => {
  it('ay adını büyük harfle verir', () => {
    expect(formatRecapMonthLabel('2025-12-01').toLowerCase()).toContain('aral')
  })
})

describe('parseRecapDetail', () => {
  const baseRow = {
    period_type: 'year',
    period_label: '2025',
    payload: {
      cover: { issue_label: 'ROSSO', period_label: '2025' },
      manifesto: { minutes: 24000, tracks: 1200, artists: 400, dominant_genre: 'pop' },
      top_artists: [{ name: 'Dolu Kadehi Ters Tut', plays: 500, image_url: null }],
      top_tracks: [{ title: 'Nightcall', artist: 'Kavinsky', plays: 90, image_url: null }],
      discovery: {
        month_start: '2025-12-01',
        new_artists: 34,
        new_tracks: 103,
        top_track: { title: 'A', artist: 'B', image_url: null },
      },
      streak: { days: 12, start: '2025-01-01', end: '2025-01-12' },
      peak_day: {
        day: '2025-03-15',
        minutes: 180,
        plays: 40,
        tracks: [{ title: 'T', artist: 'A', plays: 5 }],
      },
      soundscape: { hourly: Array(24).fill(0), peak_hour: 22 },
      mood: { party: 10, love: 20, sad: 5, angry: 2, unclassified: 3 },
      obsession: {
        title: 'Obs',
        artist: 'Art',
        plays: 100,
        hours: 5,
        share_pct: 12,
        span_days: 30,
        peak_window_plays: 20,
        peak_window_start: '2025-06-01',
      },
      top_albums: [
        { album: 'Alb', artist: 'Art', distinct_tracks: 5, plays: 50, hours: 2 },
      ],
      extras: {
        genre_variety: { genre_count: 18, top_genre: 'pop', top_genre_pct: 0.3 },
        discovery_total: {
          new_artists: 200,
          new_tracks: 500,
          total_artists: 400,
          total_tracks: 1200,
          discovery_rate: 0.25,
        },
        number_one: {
          artist_name: 'Dolu Kadehi Ters Tut',
          artist_hours: 52.5,
          artist_plays: 500,
          track_title: null,
          track_artist: null,
          track_hours: null,
          track_plays: 0,
        },
        listening_age: {
          age: 27,
          user_age: 21,
          avg_release_year: 2019.6,
          coverage_pct: 94.6,
          sample_size: 117795,
        },
      },
    },
  }

  it('tüm alanları ve türetilmiş poster/plaketi okur', () => {
    const d = parseRecapDetail(baseRow, 'user-1', 'Selin')
    expect(d.periodType).toBe('year')
    expect(d.year).toBe(2025)
    expect(d.coverArtId).toBeTruthy()
    expect(d.manifesto?.genre_count).toBe(18)
    expect(d.manifesto?.new_artists).toBe(200)
    // A13.8 — extras.listening_age.age manifesto dipnotuna taşınır.
    expect(d.manifesto?.listening_age).toBe(27)
    expect(d.topArtists[0]?.hours).toBe(52.5)
    expect(d.discovery?.month_start).toBe('2025-12-01')
    expect(d.mood?.party).toBe(10)
    expect(d.obsession?.title).toBe('Obs')
    expect(d.numberOne?.artistHours).toBe(52.5)
    expect(d.topAlbums.length).toBe(1)
    expect(d.yearMatrix?.minutes).toBe(24000)
    expect(d.yearMatrix?.newArtists).toBe(34)
    expect(d.placard?.minutes).toBe(24000)
    expect(d.placard?.tracks).toBe(1200)
    expect(d.placard?.artists).toBe(400)
  })

  it('ad eşleşmezse #1 saat eklenmez', () => {
    const row = {
      ...baseRow,
      payload: {
        ...baseRow.payload,
        top_artists: [{ name: 'Başka', plays: 10, image_url: null }],
      },
    }
    const d = parseRecapDetail(row, 'user-1', null)
    expect(d.topArtists[0]?.hours).toBeUndefined()
  })

  it('aylık recap yearMatrix ve placard volumeLabel', () => {
    const row = {
      period_type: 'month',
      period_label: '2025-07',
      payload: {
        manifesto: { minutes: 100, tracks: 10, artists: 5, dominant_genre: null },
      },
    }
    const d = parseRecapDetail(row, 'u', 'Test')
    expect(d.year).toBeNull()
    expect(d.yearMatrix).toBeNull()
    expect(d.placard?.volumeLabel).toBe('2025-07')
  })

  // ⚠ A13.8 kirmizi cizgisi: on kosullar saglanmazsa RPC bos doner, extras'ta
  // anahtar hic olmaz -> dipnot BASILMAZ. Uydurma yas gostermek yasak (0249).
  it('extras yoksa listening_age undefined kalır (uydurma yaş basılmaz)', () => {
    const row = {
      period_type: 'month',
      period_label: '2025-07',
      payload: {
        manifesto: { minutes: 100, tracks: 10, artists: 5, dominant_genre: null },
      },
    }
    const d = parseRecapDetail(row, 'u', 'Test')
    expect(d.manifesto?.listening_age).toBeUndefined()
    expect(d.manifesto?.genre_count).toBeUndefined()
  })
})
