import 'server-only'

import type { SupabaseClient } from '@supabase/supabase-js'
import { moodByKey, type MoodKey } from '@/lib/analytics/mood'
import type { AiCandidateTrack, MoodCurationRequest } from './gemini-client'

/**
 * AI kürasyonu için minimal context hazırlar.
 *
 * Efendim'in kuralı (2026-09-18, §7): *"Her AI çağrısında bütün kullanıcı
 * datasını göndermek yerine yalnızca gerekli context gönderilmeli."* Bu
 * dosya tam olarak o yedi parçayı toplar ve fazlasını GÖNDERMEZ — hem
 * gizlilik hem token maliyeti için.
 *
 * ⚠ Cron bağlamında (service_role) çalışır; `taste-profile.ts`'teki
 * fonksiyonlar kullanıcı oturumuna (`auth.uid()`) dayandığı için burada
 * KULLANILMAZ — tablolar service client ile doğrudan okunur.
 */

/** Aday havuzu boyutu — AI bunlar arasından `MOOD_TRACK_LIMIT` kadar seçer. */
export const ADAY_HAVUZU_BOYUTU = 200

interface MoodPlaylistRow {
  track_id: string | null
  title: string | null
  artist_name: string | null
  play_count: number | string | null
}

export interface MoodAiContextInput {
  supabase: SupabaseClient
  userId: string
  moodKey: MoodKey
  candidates: MoodPlaylistRow[]
  hiddenTrackIds: string[]
  previousTrackIds: string[]
  targetCount: number
}

/** `user_taste_profile` + `user_genre_vectors`'ten kısa bir zevk özeti. */
async function buildTasteSummary(supabase: SupabaseClient, userId: string): Promise<string> {
  const parcalar: string[] = []
  try {
    const { data: profil } = await supabase
      .from('user_taste_profile')
      .select('dominant_genre, identity_words, is_night_owl, peak_hour')
      .eq('user_id', userId)
      .maybeSingle()

    if (profil) {
      const p = profil as {
        dominant_genre?: string | null
        identity_words?: string[] | null
        is_night_owl?: boolean | null
        peak_hour?: number | null
      }
      if (p.dominant_genre) parcalar.push(`Dominant genre: ${p.dominant_genre}`)
      if (p.identity_words?.length) parcalar.push(`Listener identity: ${p.identity_words.slice(0, 5).join(', ')}`)
      if (p.peak_hour != null) parcalar.push(`Peak listening hour: ${p.peak_hour}:00`)
      if (p.is_night_owl) parcalar.push('Night owl listener')
    }
  } catch {
    /* taste profili ikincil — yoksa AI diğer sinyallerle çalışır */
  }

  try {
    const { data: vektor } = await supabase
      .from('user_genre_vectors')
      .select('vector')
      .eq('user_id', userId)
      .maybeSingle()

    const raw = (vektor as { vector?: Record<string, number> } | null)?.vector
    if (raw) {
      const top = Object.entries(raw)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([g]) => g)
      if (top.length) parcalar.push(`Top genres: ${top.join(', ')}`)
    }
  } catch {
    /* tür vektörü ikincil */
  }

  return parcalar.length ? parcalar.join('. ') : 'No taste profile computed yet.'
}

/** Son 30 günün en çok dinlenen sanatçıları — kısa metin. */
async function buildRecentListening(supabase: SupabaseClient, userId: string): Promise<string> {
  try {
    const otuzGunOnce = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
    const { data } = await supabase
      .from('play_events')
      .select('track_id, tracks(artists)')
      .eq('user_id', userId)
      .gte('played_at', otuzGunOnce)
      .limit(500)

    const sayac = new Map<string, number>()
    for (const satir of (data ?? []) as Array<{ tracks?: { artists?: string[] } | null }>) {
      const sanatci = satir.tracks?.artists?.[0]
      if (sanatci) sayac.set(sanatci, (sayac.get(sanatci) ?? 0) + 1)
    }
    const top = [...sayac.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([a]) => a)

    return top.length ? `Most played artists in the last 30 days: ${top.join(', ')}` : 'No recent listening data.'
  } catch {
    return 'No recent listening data.'
  }
}

/**
 * Sanatçı ceza notu — `hidden_track_ids`'ten türetilir (SQL'deki
 * `mood_artist_penalty_carpan` ile AYNI kaynak, migration 0311).
 * AI'ın yumuşak önceliklendirme yapması için; hard rule değil.
 */
async function buildArtistPenaltyNote(
  supabase: SupabaseClient,
  hiddenTrackIds: string[],
): Promise<string> {
  if (hiddenTrackIds.length === 0) return ''
  try {
    const { data } = await supabase
      .from('tracks')
      .select('artists')
      .in('id', hiddenTrackIds.slice(0, 200))

    const sayac = new Map<string, number>()
    for (const satir of (data ?? []) as Array<{ artists?: string[] | null }>) {
      const sanatci = satir.artists?.[0]
      if (sanatci) sayac.set(sanatci, (sayac.get(sanatci) ?? 0) + 1)
    }
    const cezali = [...sayac.entries()]
      .filter(([, n]) => n >= 1)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 15)
      .map(([a, n]) => `${a} (${n} removed)`)

    return cezali.length
      ? `Artists the user has removed tracks from (give these lower priority, but do not exclude them entirely): ${cezali.join(', ')}.`
      : ''
  } catch {
    return ''
  }
}

/** Yedi parçalık AI context'ini kurar. */
export async function buildMoodAiContext(
  input: MoodAiContextInput,
): Promise<MoodCurationRequest | null> {
  const mood = moodByKey(input.moodKey)
  if (!mood) return null

  const candidates: AiCandidateTrack[] = input.candidates
    .filter((c) => c.track_id)
    .map((c) => ({
      id: c.track_id as string,
      t: (c.title ?? '').slice(0, 120),
      a: (c.artist_name ?? '').slice(0, 80),
      pc: Number(c.play_count ?? 0),
    }))

  if (candidates.length === 0) return null

  const [userTasteSummary, recentListening, artistPenaltyNote] = await Promise.all([
    buildTasteSummary(input.supabase, input.userId),
    buildRecentListening(input.supabase, input.userId),
    buildArtistPenaltyNote(input.supabase, input.hiddenTrackIds),
  ])

  return {
    playlistDefinition: `"${mood.title}" — ${mood.tagline}`,
    userTasteSummary,
    recentListening,
    previousTrackIds: input.previousTrackIds,
    hiddenCount: input.hiddenTrackIds.length,
    artistPenaltyNote,
    candidates,
    targetCount: input.targetCount,
  }
}
