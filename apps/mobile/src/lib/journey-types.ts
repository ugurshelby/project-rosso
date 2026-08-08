/**
 * Musical Journey tipleri — web `src/lib/journey/read.ts` ile hizalı.
 */

export interface JourneyEra {
  label: string
  startYear: number
  endYear: number
  title: string
  obsession: { title: string; artist: string; plays: number } | null
}

export interface JourneyArc {
  firstTrack: {
    title: string
    artist: string
    playedAt: string
    trackId: string | null
    imageUrl: string | null
  }
  lastTrack: {
    title: string
    artist: string
    playedAt: string
    trackId: string | null
    imageUrl: string | null
  }
  eras: JourneyEra[]
  biggestShift: { from: string; to: string; year: string } | null
  car: { sessions: number; hours: number } | null
}

export interface GenreSlice {
  label: string
  share: number
}

export interface JourneyYear {
  year: number
  playCount: number
  totalMinutes: number
  trackCount: number
  artistCount: number
  newArtistCount: number
  discoveryRate: number
  loyalty: number
  genreLabel: string
  genreVariety: number
  dominantShare: number
  genreBreakdown: GenreSlice[]
  isBreakpoint: boolean
  topTrack: { title: string; artist: string; plays: number } | null
}

export interface JourneyCover {
  trackId: string
  title: string
  artist: string
  spotifyId: string | null
  imageUrl: string | null
  plays: number
}

export interface JourneyYearsPackage {
  years: JourneyYear[]
  covers: Record<number, JourneyCover[]>
  generatedAt: string
}

/** Paket satırı ham şekil (snake_case). */
export interface RawJourneyPkgPayload {
  year: number
  play_count: number
  total_minutes: number
  track_count: number
  artist_count: number
  new_artist_count: number
  discovery_rate: number
  loyalty: number
  genre_label: string | null
  genre_variety: number
  dominant_share: number
  genre_breakdown: GenreSlice[] | null
  is_breakpoint: boolean
  top_track_title: string | null
  top_track_artist: string | null
  top_track_plays: number | null
  covers?: {
    track_id: string
    title: string
    artist: string | null
    spotify_id: string | null
    image_url: string | null
    plays: number
  }[]
}

export interface JourneyPlayedRow {
  track_id: string
  title: string
  artist: string | null
  image_url: string | null
  played_at: string
}
