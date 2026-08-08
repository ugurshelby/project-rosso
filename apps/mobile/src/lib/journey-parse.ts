import type {
  JourneyArc,
  JourneyCover,
  JourneyYear,
  JourneyYearsPackage,
  RawJourneyPkgPayload,
} from './journey-types'

/** `JourneyYearsScreen` geriye uyumluluk — paket snake_case. */
export interface JourneyYearRow {
  year: number
  play_count: number
  total_minutes: number
  artist_count: number
  new_artist_count: number
  discovery_rate: number
  genre_label: string | null
  genre_variety: number
  covers?: JourneyCoverRow[]
}

export interface JourneyCoverRow {
  title: string
  artist: string | null
  image_url: string | null
  plays: number
  track_id: string | null
}

export function mapJourneyPkgYear(p: RawJourneyPkgPayload): JourneyYear {
  return {
    year: p.year,
    playCount: Number(p.play_count),
    totalMinutes: Number(p.total_minutes),
    trackCount: Number(p.track_count),
    artistCount: Number(p.artist_count),
    newArtistCount: Number(p.new_artist_count),
    discoveryRate: Number(p.discovery_rate),
    loyalty: Number(p.loyalty),
    genreLabel: p.genre_label ?? '',
    genreVariety: Number(p.genre_variety),
    dominantShare: Number(p.dominant_share),
    genreBreakdown: p.genre_breakdown ?? [],
    isBreakpoint: p.is_breakpoint,
    topTrack: p.top_track_title
      ? {
          title: p.top_track_title,
          artist: p.top_track_artist ?? 'Bilinmeyen sanatçı',
          plays: Number(p.top_track_plays ?? 0),
        }
      : null,
  }
}

export function mapJourneyPkgCovers(
  payload: RawJourneyPkgPayload,
  coversPerYear: number,
): JourneyCover[] {
  return (payload.covers ?? []).slice(0, coversPerYear).map((c) => ({
    trackId: c.track_id,
    title: c.title,
    artist: c.artist ?? 'Bilinmeyen sanatçı',
    spotifyId: c.spotify_id,
    imageUrl: c.image_url,
    plays: Number(c.plays),
  }))
}

export function parseJourneyYearsPackage(
  rows: { year: number; payload: RawJourneyPkgPayload; generated_at: string }[],
  coversPerYear = 12,
): JourneyYearsPackage | null {
  if (rows.length === 0) return null

  const years: JourneyYear[] = []
  const covers: Record<number, JourneyCover[]> = {}

  for (const row of rows) {
    years.push(mapJourneyPkgYear(row.payload))
    covers[row.year] = mapJourneyPkgCovers(row.payload, coversPerYear)
  }

  return {
    years,
    covers,
    generatedAt: rows[0]?.generated_at ?? new Date().toISOString(),
  }
}

export function journeyYearToRow(
  year: JourneyYear,
  covers: JourneyCover[] = [],
): JourneyYearRow {
  return {
    year: year.year,
    play_count: year.playCount,
    total_minutes: year.totalMinutes,
    artist_count: year.artistCount,
    new_artist_count: year.newArtistCount,
    discovery_rate: year.discoveryRate,
    genre_label: year.genreLabel || null,
    genre_variety: year.genreVariety,
    covers: covers.map((c) => ({
      title: c.title,
      artist: c.artist,
      image_url: c.imageUrl,
      plays: c.plays,
      track_id: c.trackId,
    })),
  }
}

interface RawTrack {
  title?: string
  artist?: string
  played_at?: string
  plays?: number
}

interface RawEra {
  label?: string
  start_year?: number
  end_year?: number
  title?: string
  obsession?: RawTrack | null
}

export function mapJourneyArc(p: Record<string, unknown>): JourneyArc | null {
  const first = p.first_track as RawTrack | undefined
  const last = p.last_track as RawTrack | undefined
  if (!first?.title || !last?.title) return null

  const rawEras = (p.eras as RawEra[] | undefined) ?? []
  const shift = p.biggest_shift as { from?: string; to?: string; year?: string } | null

  const rawCar = p.car as { sessions?: number; hours?: number } | null | undefined
  const car =
    rawCar && (rawCar.sessions ?? 0) > 0
      ? { sessions: rawCar.sessions ?? 0, hours: Number(rawCar.hours ?? 0) }
      : null

  return {
    firstTrack: {
      title: first.title,
      artist: first.artist ?? 'Bilinmeyen sanatçı',
      playedAt: first.played_at ?? '',
      trackId: null,
      imageUrl: null,
    },
    lastTrack: {
      title: last.title ?? '',
      artist: last.artist ?? 'Bilinmeyen sanatçı',
      playedAt: last.played_at ?? '',
      trackId: null,
      imageUrl: null,
    },
    eras: rawEras.map((e) => ({
      label: e.label ?? '',
      startYear: e.start_year ?? 0,
      endYear: e.end_year ?? 0,
      title: e.title ?? '',
      obsession: e.obsession?.title
        ? {
            title: e.obsession.title,
            artist: e.obsession.artist ?? 'Bilinmeyen sanatçı',
            plays: e.obsession.plays ?? 0,
          }
        : null,
    })),
    biggestShift:
      shift?.from && shift.to
        ? { from: shift.from, to: shift.to, year: shift.year ?? '' }
        : null,
    car,
  }
}

export function mapJourneyRpcCovers(
  rows: {
    track_id: string
    title: string
    artist: string | null
    spotify_id: string | null
    image_url: string | null
    plays: number
  }[],
): JourneyCover[] {
  return rows.map((r) => ({
    trackId: r.track_id,
    title: r.title,
    artist: r.artist ?? 'Bilinmeyen sanatçı',
    spotifyId: r.spotify_id,
    imageUrl: r.image_url,
    plays: Number(r.plays),
  }))
}

/** İlk parça kapak yoksa mozaikten eşleşen kapak bul (web journey-view). */
export function enrichArcFirstTrack(
  arc: JourneyArc,
  covers: Record<number, JourneyCover[]>,
): JourneyArc {
  if (arc.firstTrack.trackId || arc.firstTrack.imageUrl) return arc

  const norm = (value: string) => value.trim().toLowerCase()
  const match =
    Object.values(covers)
      .flat()
      .find(
        (cover) =>
          norm(cover.title) === norm(arc.firstTrack.title) &&
          norm(cover.artist) === norm(arc.firstTrack.artist),
      ) ?? null

  if (!match) return arc

  return {
    ...arc,
    firstTrack: {
      ...arc.firstTrack,
      trackId: match.trackId,
      imageUrl: match.imageUrl,
    },
  }
}

/** Kırılma yılı ve bir önceki yıl — web `journey-view` breakpoint mantığı. */
export function findJourneyBreakpointPair(years: JourneyYear[]): {
  breakpointYear: JourneyYear | null
  prevOfBreak: JourneyYear | null
} {
  const breakpointYear = years.find((y) => y.isBreakpoint) ?? null
  if (!breakpointYear) return { breakpointYear: null, prevOfBreak: null }
  const idx = years.findIndex((y) => y.year === breakpointYear.year)
  const prevOfBreak = idx > 0 ? years[idx - 1]! : null
  return { breakpointYear, prevOfBreak }
}
