/**
 * Recap donmuş payload tipleri — web `src/lib/recap/read.ts` ile hizalı.
 * Okuma katmanı; hesap yok, cron üretir.
 */

export interface RecapCoverPayload {
  issue_label: string
  period_label: string
}

export interface RecapManifestoPayload {
  minutes: number
  tracks: number
  artists: number
  dominant_genre: string | null
  car_hours?: number
  car_sessions?: number
}

/** Manifesto + extras dipnotları (web page.tsx ile aynı birleşim). */
export interface RecapManifestoEnriched extends RecapManifestoPayload {
  genre_count?: number
  new_artists?: number
  /** A13.8 — dinleme yaşı; alan yoksa satır basılmaz (migration 0249). */
  listening_age?: number
}

export interface RecapArtist {
  name: string
  plays: number
  image_url: string | null
  /** A13.3 — yalnız #1 ve ad eşleşmesi varsa extras'tan. */
  hours?: number | null
}

export interface RecapTrack {
  title: string
  artist: string | null
  plays: number
  image_url: string | null
}

export interface RecapDiscovery {
  month_start: string
  new_artists: number
  new_tracks: number
  top_artist?: { name: string; image_url: string | null } | null
  top_track?: { title: string; artist: string | null; image_url: string | null } | null
}

export interface RecapStreak {
  days: number
  start: string
  end: string
}

export interface RecapPeakDay {
  day: string
  minutes: number
  plays: number
  tracks: Array<{
    title: string
    artist: string | null
    plays: number
    image_url?: string | null
  }>
}

export interface RecapSoundscape {
  hourly: number[]
  peak_hour: number
}

export interface RecapMood {
  party: number
  love: number
  sad: number
  angry: number
  unclassified: number
}

export interface RecapObsession {
  title: string
  artist: string
  plays: number
  hours: number
  share_pct: number
  span_days: number
  peak_window_plays: number
  peak_window_start: string | null
  /** top_tracks / peak_day eşleşmesinden — sunum katmanı. */
  image_url?: string | null
}

export interface RecapAlbum {
  album: string
  artist: string
  distinct_tracks: number
  plays: number
  hours: number
}

export interface RecapExtras {
  discovery_total?: {
    new_artists: number
    new_tracks: number
    total_artists: number
    total_tracks: number
    discovery_rate: number | null
  }
  number_one?: {
    artist_name: string | null
    artist_hours: number | null
    artist_plays: number
    track_title: string | null
    track_artist: string | null
    track_hours: number | null
    track_plays: number
  }
  genre_variety?: {
    genre_count: number
    top_genre: string | null
    top_genre_pct: number | null
  }
  /** A13.8 — dinleme yaşı; anahtar yoksa ön koşullar sağlanmamıştır. */
  listening_age?: {
    age: number
    user_age: number
    avg_release_year: number | null
    coverage_pct: number | null
    sample_size: number
  }
}

/** Kart 9 — yıllık poster (payload alanı değil, türetilir). */
export interface RecapYearMatrix {
  minutes: number | null
  newArtists: number | null
  streakDays: number | null
  peakDayLabel: string | null
}

/** Kart 11 — #1'e ayrılan saat (extras.number_one'dan türetilir). */
export interface RecapNumberOne {
  artistName: string | null
  artistHours: number | null
  trackTitle: string | null
  trackArtist: string | null
  trackHours: number | null
}

/** Kart 13 — kapanış plaketi (türetilir). */
export interface RecapPlacard {
  volumeLabel: string
  minutes: number
  tracks: number
  artists: number
  coverArtId: string
}

export interface RecapDetailData {
  periodType: string
  periodLabel: string
  year: number | null
  /** `pickRecapCoverArt(userId:periodLabel)` — vibe kapak havuzu. */
  coverArtId: string
  cover: RecapCoverPayload | null
  manifesto: RecapManifestoEnriched | null
  topArtists: RecapArtist[]
  topTracks: RecapTrack[]
  discovery: RecapDiscovery | null
  streak: RecapStreak | null
  peakDay: RecapPeakDay | null
  soundscape: RecapSoundscape | null
  mood: RecapMood | null
  obsession: RecapObsession | null
  numberOne: RecapNumberOne | null
  topAlbums: RecapAlbum[]
  extras: RecapExtras | null
  yearMatrix: RecapYearMatrix | null
  placard: RecapPlacard | null
}
