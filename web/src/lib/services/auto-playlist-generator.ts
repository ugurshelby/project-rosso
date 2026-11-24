import 'server-only'

import { createHash } from 'node:crypto'
import { z } from 'zod'
import { createServiceClient } from '@/lib/supabase/server'
import { bekleyenDonemler, donemAdi, type Donem } from '@/lib/playlists/otomatik-donem'
import {
  findAutomaticSpotifyPlaylist,
  prepareAutomaticSpotifyPlaylist,
  readAutomaticSpotifyItems,
  replaceAutomaticSpotifyItems,
  SpotifyCreateRejected,
  SpotifyPlaylistRemoved,
} from '@/lib/playlists/spotify-otomatik'

const ruleSchema = z.object({
  id: z.uuid(),
  user_id: z.uuid(),
  rule_type: z.enum(['top_month', 'top_year', 'morning_routine', 'nostalgia', 'most_skipped', 'obsession']),
  track_count: z.union([z.literal(20), z.literal(50), z.literal(100)]),
  target_platforms: z.array(z.string()),
  sort_by: z.enum(['plays', 'duration']),
  name_format: z.string().nullable(),
  created_at: z.string(),
})

type AutoPlaylistRule = z.infer<typeof ruleSchema>
type ServiceClient = Awaited<ReturnType<typeof createServiceClient>>

export interface RuleExecutionResult {
  ruleId: string
  userId: string
  ruleType: string
  donem: string
  status: 'completed' | 'skipped' | 'empty' | 'partial' | 'failed'
  playlistId?: string
  trackCount: number
  error?: string
}

const RULE_LIMIT = 300
const PERIOD_LIMIT = 3
const PLATFORM = 'spotify'
const LEASE_MS = 6 * 60_000 // Longer than the route's 300s hard limit.
const CREATE_PENDING = 'Spotify creation requires reconciliation'
const RUN_FIELDS = 'id, ran_at, status, generated_playlist_id, error_message'
const runSchema = z.object({
  id: z.uuid(),
  ran_at: z.string(),
  status: z.enum(['pending', 'completed', 'partial', 'failed']),
  generated_playlist_id: z.string().nullable(),
  error_message: z.string().nullable(),
})
type Run = z.infer<typeof runSchema>
type RunUpdate = Partial<Pick<Run, 'status' | 'error_message' | 'generated_playlist_id'>> & {
  track_count?: number
}

export async function runAutoPlaylists(deadline?: number, now = new Date()) {
  const db = await createServiceClient()
  const { data, error } = await db.from('auto_playlist_rules')
    .select('id, user_id, rule_type, track_count, target_platforms, sort_by, name_format, created_at')
    .eq('enabled', true).order('last_run_at', { ascending: true, nullsFirst: true }).order('id').limit(RULE_LIMIT)
  if (error) throw new Error(`Could not read automatic playlist rules: ${error.message}`)
  const rules = ruleSchema.array().parse(data)
    .filter((rule) => rule.target_platforms.length === 0 || rule.target_platforms.includes(PLATFORM))
  const results: RuleExecutionResult[] = []
  let deadlineReached = false

  const userIds = [...new Set(rules.map((rule) => rule.user_id))]
  const preferences = userIds.length
    ? await db.from('user_preferences').select('user_id, locale').in('user_id', userIds)
    : null
  if (preferences?.error) throw new Error(`Could not read playlist locales: ${preferences.error.message}`)
  const locales = new Map(preferences?.data?.map((row) => [row.user_id, row.locale]) ?? [])

  rules: for (const rule of rules) {
    if (deadline !== undefined && Date.now() >= deadline) {
      deadlineReached = true
      break
    }
    const periods = await pendingPeriods(db, rule, now)
    for (const period of periods.slice(0, PERIOD_LIMIT)) {
      if (deadline !== undefined && Date.now() >= deadline) {
        deadlineReached = true
        break rules
      }
      const result = await generatePeriod(db, rule, period, locales.get(rule.user_id) ?? null, deadline)
      results.push(result)
      // An active claim on an older period must not let another invocation
      // close a newer period. The newer completion would hide the older retry.
      if (result.status === 'failed' || result.status === 'partial' || result.status === 'skipped') continue rules
    }
  }
  const successful = results.filter((result) => result.status === 'completed').length
  return { rulesProcessed: results.length, successful, results, deadlineReached }
}

async function pendingPeriods(db: ServiceClient, rule: AutoPlaylistRule, now: Date): Promise<Donem[]> {
  const created = new Date(rule.created_at)
  const potential = bekleyenDonemler(rule.rule_type, new Set(), now, created)
  if (potential.length === 0) return []

  // The newest completed candidate is the cutoff, even if historical rows
  // include duplicates or exceed the REST response limit.
  const { data, error } = await db.from('auto_playlist_runs').select('donem')
    .eq('rule_id', rule.id).eq('platform', PLATFORM).eq('status', 'completed')
    .in('donem', potential.map((period) => period.anahtar))
    .order('donem', { ascending: false }).limit(1).maybeSingle()
  if (error) throw new Error(`Could not read completed playlist periods: ${error.message}`)
  return data?.donem
    ? bekleyenDonemler(rule.rule_type, new Set([data.donem]), now, created)
    : potential
}

function periodRunId(ruleId: string, period: string): string {
  // UUIDv8 derived from the rule, period and platform. The existing primary
  // key arbitrates simultaneous workers without revising historical rows.
  const hash = createHash('sha256').update(`${ruleId}:${period}:${PLATFORM}`).digest('hex')
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-8${hash.slice(13, 16)}-8${hash.slice(17, 20)}-${hash.slice(20, 32)}`
}

async function claimPeriod(db: ServiceClient, rule: AutoPlaylistRule, period: Donem): Promise<Run | null> {
  const id = periodRunId(rule.id, period.anahtar)
  const now = Date.now()
  const lease = new Date(now).toISOString()
  const { data, error } = await db.from('auto_playlist_runs').select(RUN_FIELDS).eq('id', id).maybeSingle()
  if (error) throw new Error(`Could not read playlist claim: ${error.message}`)
  if (!data) {
    const { data: row, error: insertError } = await db.from('auto_playlist_runs').insert({
      id, ran_at: lease, rule_id: rule.id, platform: PLATFORM, donem: period.anahtar,
      status: 'pending', generated_playlist_id: null, error_message: null, track_count: 0,
    }).select(RUN_FIELDS).maybeSingle()
    if (insertError?.code === '23505') return null
    if (insertError) throw new Error(`Could not claim playlist period: ${insertError.message}`)
    return runSchema.parse(row)
  }

  const run = runSchema.parse(data)
  if (run.status === 'completed' || (run.status === 'pending' && now - Date.parse(run.ran_at) < LEASE_MS)) {
    return null
  }
  const { data: row, error: updateError } = await db.from('auto_playlist_runs')
    .update({ status: 'pending', ran_at: lease })
    .eq('id', id).eq('ran_at', run.ran_at).eq('status', run.status)
    .select(RUN_FIELDS).maybeSingle()
  if (updateError) throw new Error(`Could not renew playlist claim: ${updateError.message}`)
  return row ? runSchema.parse(row) : null
}

async function writeRun(db: ServiceClient, run: Run, update: RunUpdate): Promise<Run> {
  const { data, error } = await db.from('auto_playlist_runs').update(update)
    .eq('id', run.id).eq('ran_at', run.ran_at).eq('status', 'pending')
    .select(RUN_FIELDS).maybeSingle()
  if (error) throw new Error(`Could not save playlist run: ${error.message}`)
  if (!data) throw new Error('Playlist period claim lost')
  return runSchema.parse(data)
}

async function rankedSpotifyIds(db: ServiceClient, rule: AutoPlaylistRule, period: Donem): Promise<string[]> {
  const { data, error } = await db.rpc('get_top_tracks_for_rule', {
    p_user_id: rule.user_id,
    p_from: period.from,
    p_to: period.to,
    p_limit: rule.track_count,
    p_skipped: period.skipped,
    p_hour_from: period.hourFrom ?? undefined,
    p_hour_to: period.hourTo ?? undefined,
    p_sort_by: rule.sort_by,
  })
  if (error) throw new Error(`Could not rank playlist tracks: ${error.message}`)
  const trackIds = z.array(z.object({ track_id: z.uuid() })).parse(data).map((row) => row.track_id)
  if (trackIds.length === 0) {
    if (rule.rule_type === 'top_month' || rule.rule_type === 'top_year') {
      // The ranking joins the catalogue. An unmatched play can disappear
      // from the join while the importer is still resolving its track.
      const { data: plays, error: playsError } = await db.from('play_events').select('id')
        .eq('user_id', rule.user_id).eq('incognito_mode', false)
        .gte('played_at', period.from).lt('played_at', period.to).limit(1)
      if (playsError) throw new Error(`Could not check playlist period: ${playsError.message}`)
      if (plays?.length) throw new Error('Listening history is waiting for catalogue matches')
    }
    return []
  }
  const { data: tracks, error: trackError } = await db.from('tracks').select('id, spotify_id').in('id', trackIds)
  if (trackError) throw new Error(`Could not read track catalogue: ${trackError.message}`)
  const catalogue = z.array(z.object({ id: z.uuid(), spotify_id: z.string().nullable() })).parse(tracks)
  const byId = new Map(catalogue.map((track) => [track.id, track.spotify_id]))
  const spotifyIds = trackIds.map((id) => byId.get(id))
  if (!spotifyIds.every((id): id is string => typeof id === 'string' && /^[a-zA-Z0-9]{22}$/.test(id))) {
    throw new Error('Top tracks are waiting for Spotify catalogue matches')
  }
  return [...new Set(spotifyIds)]
}

function sameOrder(left: string[], right: string[]): boolean {
  return left.length === right.length && left.every((id, index) => id === right[index])
}

async function generatePeriod(
  db: ServiceClient, rule: AutoPlaylistRule, period: Donem, locale: string | null, deadline?: number,
): Promise<RuleExecutionResult> {
  const key = { ruleId: rule.id, userId: rule.user_id, ruleType: rule.rule_type, donem: period.anahtar }
  let run: Run | null = null
  let accepted = 0
  try {
    run = await claimPeriod(db, rule, period)
    if (!run) return { ...key, status: 'skipped', trackCount: 0 }

    let playlistId = run.generated_playlist_id
    const marker = `Auto-generated by Rosso [${run.id}]`
    if (run.error_message === CREATE_PENDING) {
      playlistId = await findAutomaticSpotifyPlaylist(rule.user_id, marker, deadline)
      if (!playlistId) throw new Error(CREATE_PENDING)
      run = await writeRun(db, run, { generated_playlist_id: playlistId, error_message: null })
    }

    const expected = await rankedSpotifyIds(db, rule, period)
    if (expected.length === 0) {
      if (playlistId) throw new Error('Previously prepared Spotify playlist has no ranked tracks')
      await writeRun(db, run, { status: 'completed', track_count: 0, error_message: null })
      return { ...key, status: 'empty', trackCount: 0 }
    }

    let actual: string[]
    if (playlistId) {
      actual = await readAutomaticSpotifyItems(rule.user_id, playlistId, true)
    } else {
      const create = await prepareAutomaticSpotifyPlaylist(rule.user_id)
      run = await writeRun(db, run, { error_message: CREATE_PENDING })
      try {
        playlistId = await create(donemAdi(rule.rule_type, period, rule.name_format, locale), marker)
      } catch (error) {
        if (error instanceof SpotifyCreateRejected) run = await writeRun(db, run, { error_message: null })
        throw error
      }
      run = await writeRun(db, run, { generated_playlist_id: playlistId, error_message: null })
      actual = []
    }
    if (!sameOrder(expected, actual)) {
      await replaceAutomaticSpotifyItems(rule.user_id, playlistId, expected)
      actual = await readAutomaticSpotifyItems(rule.user_id, playlistId, false)
    }
    const found = new Set(actual)
    accepted = expected.filter((id) => found.has(id)).length
    if (!sameOrder(expected, actual)) {
      const error = 'Spotify playlist content did not match the ranked tracks'
      const status = accepted === 0 ? 'failed' : 'partial'
      await writeRun(db, run, { status, track_count: accepted, error_message: error })
      return { ...key, status, playlistId, trackCount: accepted, error }
    }

    const { error: ruleError } = await db.from('auto_playlist_rules').update({ last_run_at: new Date().toISOString() })
      .eq('id', rule.id)
    if (ruleError) throw new Error(`Could not save playlist rule timestamp: ${ruleError.message}`)
    await writeRun(db, run, { status: 'completed', track_count: accepted, error_message: null })
    return { ...key, status: 'completed', playlistId, trackCount: accepted }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    if (run) {
      try {
        if (error instanceof SpotifyPlaylistRemoved) {
          await writeRun(db, run, { status: 'completed', track_count: 0, error_message: message })
          return { ...key, status: 'skipped', trackCount: 0, error: message }
        }
        await writeRun(db, run, {
          status: 'failed',
          track_count: accepted,
          error_message: run.error_message === CREATE_PENDING ? CREATE_PENDING : message.slice(0, 500),
        })
      } catch (saveError) {
        console.error('[auto-playlist-generator] could not save failure:', saveError)
      }
    }
    console.error('[auto-playlist-generator]', rule.id, period.anahtar, message)
    return { ...key, status: 'failed', trackCount: accepted, error: message }
  }
}
