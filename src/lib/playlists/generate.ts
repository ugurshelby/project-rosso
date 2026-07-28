import 'server-only'

import { createClient } from '@/lib/supabase/server'
import { createSpotifyPlaylist, addTracksToSpotify } from '@/lib/playlists/spotify-target'

/**
 * Manuel playlist üretimi (FAZ PLAYLIST).
 *
 * Kullanıcı bir tarih aralığı + şarkı sayısı seçer; o aralıkta en çok dinlediği
 * N şarkıdan (çoktan aza) yeni Spotify playlist'i oluşturulur.
 * (2026-07-28 plan 07: YT/Apple kaldırıldı → yalnız Spotify hedefi.)
 */

/** Rosso saf Spotify (plan 07). Tip, eski çok-platform imzasını sadeleştirir. */
export type MigrationPlatform = 'spotify'

const TR_MONTHS = [
  '', 'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
]

export interface ManualPlaylistParams {
  from: string // 'YYYY-MM-DD'
  to: string // 'YYYY-MM-DD'
  count: number
  platforms: MigrationPlatform[]
  name?: string // verilmezse aralıktan türetilir
}

export interface PlatformOutcome {
  platform: MigrationPlatform
  status: 'completed' | 'partial' | 'failed'
  playlistId: string | null
  trackCount: number
  error?: string
}

export interface ManualPlaylistResult {
  ok: boolean
  name: string
  totalTracks: number
  outcomes: PlatformOutcome[]
}

/** Aralıktan otomatik playlist adı: tam ay → "Mayıs - 2026", tam yıl → "2025",
 *  serbest aralık → "1 Oca - 15 Mar 2026". (Kullanıcı kararı 2026-07-09, dil TR.) */
export function derivePlaylistName(from: string, to: string): string {
  const f = new Date(from + 'T00:00:00Z')
  const t = new Date(to + 'T00:00:00Z')

  const isMonthStart = f.getUTCDate() === 1
  const isMonthEnd = t.getUTCDate() === lastDayOfMonth(t.getUTCFullYear(), t.getUTCMonth() + 1)
  const sameMonth = f.getUTCFullYear() === t.getUTCFullYear() && f.getUTCMonth() === t.getUTCMonth()
  const sameYear = f.getUTCFullYear() === t.getUTCFullYear()

  // Tam bir takvim ayı
  if (sameMonth && isMonthStart && isMonthEnd) {
    return `${TR_MONTHS[f.getUTCMonth() + 1]} - ${f.getUTCFullYear()}`
  }
  // Tam bir takvim yılı
  if (
    sameYear && f.getUTCMonth() === 0 && f.getUTCDate() === 1 &&
    t.getUTCMonth() === 11 && t.getUTCDate() === 31
  ) {
    return String(f.getUTCFullYear())
  }
  // Serbest aralık
  const fStr = `${f.getUTCDate()} ${TR_MONTHS[f.getUTCMonth() + 1].slice(0, 3)}`
  const tStr = `${t.getUTCDate()} ${TR_MONTHS[t.getUTCMonth() + 1].slice(0, 3)} ${t.getUTCFullYear()}`
  return `${fStr} - ${tStr}`
}

function lastDayOfMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

interface TopTrackRow {
  track_id: string
  raw_track_name: string | null
  raw_artist_name: string | null
  play_count: number
}

export async function generateManualPlaylist(
  userId: string,
  params: ManualPlaylistParams,
): Promise<ManualPlaylistResult> {
  const supabase = await createClient()
  const name = params.name?.trim() || derivePlaylistName(params.from, params.to)

  // 1. En çok dinlenen N şarkı (çoktan aza) — otomatikle aynı RPC
  const { data, error } = await supabase.rpc('get_top_tracks_for_rule', {
    p_user_id: userId,
    p_from: `${params.from}T00:00:00+00:00`,
    p_to: `${params.to}T23:59:59+00:00`,
    p_limit: params.count,
  })
  if (error || !data || data.length === 0) {
    return { ok: false, name, totalTracks: 0, outcomes: [] }
  }
  const rows = data as TopTrackRow[]
  const trackUuids = rows.map((r) => r.track_id)

  // 2. Her platform için bağımsız üret (izole hata yönetimi)
  const outcomes: PlatformOutcome[] = []
  for (const platform of params.platforms) {
    const platformIds = await resolvePlatformIds(supabase, trackUuids)
    try {
      if (platformIds.length === 0) {
        outcomes.push({ platform, status: 'failed', playlistId: null, trackCount: 0, error: 'no_matched_tracks' })
        continue
      }
      const playlistId = await createSpotifyPlaylist(userId, name)
      // trackCount GERÇEKTEN eklenen sayıdır — platformIds.length yalnızca eşleşme
      // sayısıydı, ekleme başarısız olsa bile "completed" yazan bug'la aynı sınıf
      // (addTracksToSpotify addedCount ile bunu kapatır, 2026-07-13).
      const addResult = await addTracksToSpotify(userId, playlistId, platformIds)
      outcomes.push({
        platform,
        status: addResult.addedCount === trackUuids.length ? 'completed' : addResult.addedCount > 0 ? 'partial' : 'failed',
        playlistId,
        trackCount: addResult.addedCount,
      })
    } catch (err) {
      outcomes.push({
        platform,
        status: 'failed',
        playlistId: null,
        trackCount: 0,
        error: err instanceof Error ? err.message : 'unknown',
      })
    }
  }

  const ok = outcomes.some((o) => o.status !== 'failed')
  return { ok, name, totalTracks: trackUuids.length, outcomes }
}

/**
 * Hazır bir track UUID listesinden playlist oluştur (FAZ MOOD + genel).
 * generateManualPlaylist tarih aralığından türetir; bu ise track listesini
 * DOĞRUDAN alır (mood playlist'i, öneri listesi vb.). Aynı engine yazıcıları,
 * aynı rate-limit koruması (§1.6, engine.ts içinde).
 */
export async function createPlaylistFromTracks(
  userId: string,
  trackUuids: string[],
  name: string,
  platforms: MigrationPlatform[],
  description?: string,
): Promise<ManualPlaylistResult> {
  const supabase = await createClient()
  if (trackUuids.length === 0) {
    return { ok: false, name, totalTracks: 0, outcomes: [] }
  }

  const outcomes: PlatformOutcome[] = []
  for (const platform of platforms) {
    const platformIds = await resolvePlatformIds(supabase, trackUuids)
    try {
      if (platformIds.length === 0) {
        outcomes.push({ platform, status: 'failed', playlistId: null, trackCount: 0, error: 'no_matched_tracks' })
        continue
      }
      const playlistId = await createSpotifyPlaylist(userId, name, description)
      const addResult = await addTracksToSpotify(userId, playlistId, platformIds)
      outcomes.push({
        platform,
        status: addResult.addedCount === trackUuids.length ? 'completed' : addResult.addedCount > 0 ? 'partial' : 'failed',
        playlistId,
        trackCount: addResult.addedCount,
      })
    } catch (err) {
      outcomes.push({
        platform, status: 'failed', playlistId: null, trackCount: 0,
        error: err instanceof Error ? err.message : 'unknown',
      })
    }
  }

  const ok = outcomes.some((o) => o.status !== 'failed')
  return { ok, name, totalTracks: trackUuids.length, outcomes }
}

/** track uuid → platform-specific ID (tracks tablosu). Sıra korunur. */
async function resolvePlatformIds(
  supabase: Awaited<ReturnType<typeof createClient>>,
  trackUuids: string[],
): Promise<string[]> {
  const idCol = 'spotify_id'
  const { data } = await supabase.from('tracks').select(`id, ${idCol}`).in('id', trackUuids)
  if (!data) return []
  const map = new Map<string, string>()
  for (const row of data as Array<Record<string, string | null>>) {
    const pid = row[idCol]
    if (pid) map.set(row.id as string, pid)
  }
  // Orijinal sırayı koru (çoktan aza)
  return trackUuids.map((u) => map.get(u)).filter((x): x is string => Boolean(x))
}
