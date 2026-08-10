/**
 * Recap RPC satırını web `getRecapDetail` + `page.tsx` türetimleriyle hizalar.
 */

import { pickRecapCoverArt, type RecapCoverArtId } from './recap-cover'
import { cleanTrackTitle } from './recap-clean-title'
import type {
  RecapAlbum,
  RecapArtist,
  RecapCoverPayload,
  RecapDetailData,
  RecapDiscovery,
  RecapExtras,
  RecapManifestoEnriched,
  RecapManifestoPayload,
  RecapMood,
  RecapNumberOne,
  RecapObsession,
  RecapPeakDay,
  RecapPlacard,
  RecapSoundscape,
  RecapStreak,
  RecapTrack,
  RecapYearMatrix,
} from './recap-types'

export interface RecapRawRow {
  period_type: string
  period_label: string
  payload: Record<string, unknown>
}

/** 'YYYY-MM-DD' → 'ARALIK' (UTC). */
export function formatRecapMonthLabel(iso: string): string {
  const [y, m] = iso.split('-').map(Number)
  if (!y || !m) return ''
  return new Intl.DateTimeFormat('tr-TR', { month: 'long', timeZone: 'UTC' })
    .format(new Date(Date.UTC(y, m - 1, 1)))
    .toLocaleUpperCase('tr-TR')
}

/** 'YYYY-MM-DD' → '12 EKİM' (UTC). */
export function formatRecapDayLabel(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return ''
  return new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', timeZone: 'UTC' })
    .format(new Date(Date.UTC(y, m - 1, d)))
    .toLocaleUpperCase('tr-TR')
}

/** 'YYYY-MM-DD' → 'TEMMUZ 2025' (UTC). */
export function formatRecapMonthYear(iso: string | null): string | null {
  if (!iso) return null
  const [y, m] = iso.split('-').map(Number)
  if (!y || !m) return null
  return new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(Date.UTC(y, m - 1, 1)))
    .toLocaleUpperCase('tr-TR')
}

/** 'YYYY-MM-DD' → '15 MART' (UTC — web recap page ile aynı). */
export function formatRecapBigDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return ''
  return new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', timeZone: 'UTC' })
    .format(new Date(Date.UTC(y, m - 1, d)))
    .toLocaleUpperCase('tr-TR')
}

function asRecord(v: unknown): Record<string, unknown> | null {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null
}

function parseExtras(raw: unknown): RecapExtras | null {
  const e = asRecord(raw)
  if (!e) return null
  const out: RecapExtras = {}
  const dt = asRecord(e.discovery_total)
  if (dt) {
    out.discovery_total = {
      new_artists: Number(dt.new_artists ?? 0),
      new_tracks: Number(dt.new_tracks ?? 0),
      total_artists: Number(dt.total_artists ?? 0),
      total_tracks: Number(dt.total_tracks ?? 0),
      discovery_rate: dt.discovery_rate != null ? Number(dt.discovery_rate) : null,
    }
  }
  const no = asRecord(e.number_one)
  if (no) {
    out.number_one = {
      artist_name: (no.artist_name as string | null) ?? null,
      artist_hours: no.artist_hours != null ? Number(no.artist_hours) : null,
      artist_plays: Number(no.artist_plays ?? 0),
      track_title: (no.track_title as string | null) ?? null,
      track_artist: (no.track_artist as string | null) ?? null,
      track_hours: no.track_hours != null ? Number(no.track_hours) : null,
      track_plays: Number(no.track_plays ?? 0),
    }
  }
  const gv = asRecord(e.genre_variety)
  if (gv) {
    out.genre_variety = {
      genre_count: Number(gv.genre_count ?? 0),
      top_genre: (gv.top_genre as string | null) ?? null,
      top_genre_pct: gv.top_genre_pct != null ? Number(gv.top_genre_pct) : null,
    }
  }
  // A13.8 — dinleme yaşı. Payload'da anahtar yoksa hiç yazılmaz; kart da o
  // zaman satır basmaz (ön koşullar sağlanmamış demektir — migration 0249).
  const la = asRecord(e.listening_age)
  if (la && la.age != null) {
    out.listening_age = {
      age: Number(la.age),
      user_age: Number(la.user_age ?? 0),
      avg_release_year: la.avg_release_year != null ? Number(la.avg_release_year) : null,
      coverage_pct: la.coverage_pct != null ? Number(la.coverage_pct) : null,
      sample_size: Number(la.sample_size ?? 0),
    }
  }
  return Object.keys(out).length > 0 ? out : null
}

function parseDiscovery(raw: unknown): RecapDiscovery | null {
  const d = asRecord(raw)
  if (!d || !d.month_start) return null
  const out: RecapDiscovery = {
    month_start: String(d.month_start),
    new_artists: Number(d.new_artists ?? 0),
    new_tracks: Number(d.new_tracks ?? 0),
  }
  const ta = asRecord(d.top_artist)
  if (ta?.name) {
    out.top_artist = {
      name: String(ta.name),
      image_url: (ta.image_url as string | null) ?? null,
    }
  }
  const tt = asRecord(d.top_track)
  if (tt?.title) {
    out.top_track = {
      title: String(tt.title),
      artist: (tt.artist as string | null) ?? null,
      image_url: (tt.image_url as string | null) ?? null,
    }
  }
  return out
}

function enrichManifesto(
  manifesto: RecapManifestoPayload | null,
  extras: RecapExtras | null,
): RecapManifestoEnriched | null {
  if (!manifesto) return null
  return {
    ...manifesto,
    genre_count: extras?.genre_variety?.genre_count,
    new_artists: extras?.discovery_total?.new_artists,
    // A13.8 — anahtar yoksa undefined kalır, kart satırı basmaz (web ile aynı).
    listening_age: extras?.listening_age?.age,
  }
}

function enrichTopArtists(
  artists: RecapArtist[],
  extras: RecapExtras | null,
): RecapArtist[] {
  if (artists.length === 0) return artists
  const no = extras?.number_one
  if (!no?.artist_name) return artists
  return artists.map((a, i) =>
    i === 0 && no.artist_name === a.name
      ? { ...a, hours: no.artist_hours }
      : a,
  )
}

function buildYearMatrix(
  year: number | null,
  manifesto: RecapManifestoPayload | null,
  discovery: RecapDiscovery | null,
  streak: RecapStreak | null,
  peakDay: RecapPeakDay | null,
): RecapYearMatrix | null {
  if (year === null) return null
  return {
    minutes: manifesto?.minutes ?? null,
    newArtists: discovery?.new_artists ?? null,
    streakDays: streak?.days ?? null,
    peakDayLabel: peakDay ? formatRecapBigDate(peakDay.day) : null,
  }
}

function buildNumberOne(extras: RecapExtras | null): RecapNumberOne | null {
  const no = extras?.number_one
  if (!no) return null
  const showArtist = Boolean(no.artist_name && no.artist_hours != null && no.artist_hours > 0)
  const showTrack = Boolean(no.track_title && no.track_hours != null && no.track_hours > 0)
  if (!showArtist && !showTrack) return null
  return {
    artistName: no.artist_name,
    artistHours: no.artist_hours,
    trackTitle: no.track_title,
    trackArtist: no.track_artist,
    trackHours: no.track_hours,
  }
}

function findObsessionImage(
  title: string,
  topTracks: RecapTrack[],
  peakDay: RecapPeakDay | null,
): string | null {
  const norm = (s: string) => cleanTrackTitle(s).trim().toLowerCase()
  const key = norm(title)
  const fromTop = topTracks.find((t) => norm(t.title) === key)
  if (fromTop?.image_url) return fromTop.image_url
  const fromPeak = peakDay?.tracks.find((t) => norm(t.title) === key)
  return fromPeak?.image_url ?? null
}

function enrichObsession(
  obsession: RecapObsession | null,
  topTracks: RecapTrack[],
  peakDay: RecapPeakDay | null,
): RecapObsession | null {
  if (!obsession) return null
  return {
    ...obsession,
    image_url: findObsessionImage(obsession.title, topTracks, peakDay),
  }
}

function buildPlacard(
  year: number | null,
  periodLabel: string,
  manifesto: RecapManifestoPayload | null,
  coverArtId: RecapCoverArtId,
): RecapPlacard | null {
  if (!manifesto || manifesto.minutes <= 0) return null
  return {
    volumeLabel:
      year !== null ? `VOL. ${year}` : periodLabel.toLocaleUpperCase('tr-TR'),
    minutes: manifesto.minutes,
    tracks: manifesto.tracks,
    artists: manifesto.artists,
    coverArtId,
  }
}

/**
 * Donmuş payload → mobil `RecapDetailData`.
 * @param userId Kapak sanat tohumu (`userId:periodLabel`)
 */
export function parseRecapDetail(
  row: RecapRawRow,
  userId: string,
  _displayName: string | null,
): RecapDetailData {
  const payload = row.payload ?? {}
  const yearMatch = /^\d{4}$/.exec(row.period_label)
  const year = yearMatch ? Number(row.period_label) : null
  const coverArtId = pickRecapCoverArt(`${userId}:${row.period_label}`)

  const manifestoRaw = (payload.manifesto ?? null) as RecapManifestoPayload | null
  const extras = parseExtras(payload.extras)
  const manifesto = enrichManifesto(manifestoRaw, extras)
  const topArtists = enrichTopArtists(
    (payload.top_artists ?? []) as RecapArtist[],
    extras,
  )
  const discovery = parseDiscovery(payload.discovery)
  const streak = (payload.streak ?? null) as RecapStreak | null
  const topTracks = (payload.top_tracks ?? []) as RecapTrack[]

  return {
    periodType: row.period_type,
    periodLabel: row.period_label,
    year,
    coverArtId,
    cover: (payload.cover ?? null) as RecapCoverPayload | null,
    manifesto,
    topArtists,
    topTracks,
    discovery,
    streak,
    peakDay: (payload.peak_day ?? null) as RecapPeakDay | null,
    soundscape: (payload.soundscape ?? null) as RecapSoundscape | null,
    mood: (payload.mood ?? null) as RecapMood | null,
    obsession: enrichObsession(
      (payload.obsession ?? null) as RecapObsession | null,
      topTracks,
      (payload.peak_day ?? null) as RecapPeakDay | null,
    ),
    numberOne: buildNumberOne(extras),
    topAlbums: (payload.top_albums ?? []) as RecapAlbum[],
    extras,
    yearMatrix: buildYearMatrix(
      year,
      manifestoRaw,
      discovery,
      streak,
      (payload.peak_day ?? null) as RecapPeakDay | null,
    ),
    placard: buildPlacard(year, row.period_label, manifestoRaw, coverArtId),
  }
}
