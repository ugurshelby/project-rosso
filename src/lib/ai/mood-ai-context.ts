import 'server-only'

import type { SupabaseClient } from '@supabase/supabase-js'
import { moodByKey, type MoodKey } from '@/lib/analytics/mood'
import { systemLog } from '@/lib/observability/logger'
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
    /*
     * ⚠ 2026-09-19'da DÜZELTİLDİ: buradaki select `dominant_genre` da
     * istiyordu — ama o kolon `user_taste_profile`'da YOK, `user_genre_vectors`
     * tablosunda. PostgREST bilinmeyen kolon için satır değil HATA döndürür;
     * kod yalnız `data`ya baktığı ve `error`ı yok saydığı için blok sessizce
     * boş geçiyordu. Sonuç: identity_words / peak_hour / is_night_owl AI'a
     * HİÇ ulaşmamış. Ders 14'ün aynısı — "başarılı görünen" bir yol, bir
     * katman aşağıda kırıktı. Artık `error` açıkça kontrol ediliyor.
     */
    const { data: profil, error } = await supabase
      .from('user_taste_profile')
      .select('identity_words, is_night_owl, peak_hour, entropy, exploration_rate')
      .eq('user_id', userId)
      .maybeSingle()

    if (error) throw new Error(error.message)

    if (profil) {
      const p = profil as {
        identity_words?: string[] | null
        is_night_owl?: boolean | null
        peak_hour?: number | null
        entropy?: number | null
        exploration_rate?: number | null
      }
      if (p.identity_words?.length) parcalar.push(`Listener identity: ${p.identity_words.slice(0, 5).join(', ')}`)
      if (p.peak_hour != null) parcalar.push(`Peak listening hour: ${p.peak_hour}:00`)
      if (p.is_night_owl) parcalar.push('Night owl listener')
      if (p.entropy != null) {
        parcalar.push(
          Number(p.entropy) >= 3 ? 'Taste is broad and scattered' : 'Taste is focused on a few genres',
        )
      }
      if (p.exploration_rate != null && Number(p.exploration_rate) >= 0.5) {
        parcalar.push('Open to unfamiliar tracks')
      }
    }
  } catch (err) {
    // Taste profili ikincil — yoksa AI diğer sinyallerle çalışır. Ama artık
    // SESSİZ değil: şema kayması bir daha fark edilmeden geçmesin.
    void systemLog({
      operation: 'mood_ai_context',
      userId,
      severity: 'warn',
      errorMessage: `taste profili okunamadi: ${err instanceof Error ? err.message : String(err)}`,
    })
  }

  try {
    const { data: vektor, error } = await supabase
      .from('user_genre_vectors')
      .select('vector, dominant_genre')
      .eq('user_id', userId)
      .maybeSingle()

    if (error) throw new Error(error.message)

    const v = vektor as { vector?: Record<string, number> | null; dominant_genre?: string | null } | null
    if (v?.dominant_genre) parcalar.push(`Dominant genre: ${v.dominant_genre}`)
    if (v?.vector) {
      const top = Object.entries(v.vector)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([g]) => g)
      if (top.length) parcalar.push(`Top genres: ${top.join(', ')}`)
    }
  } catch (err) {
    void systemLog({
      operation: 'mood_ai_context',
      userId,
      severity: 'warn',
      errorMessage: `tur vektoru okunamadi: ${err instanceof Error ? err.message : String(err)}`,
    })
  }

  /*
   * Katman B davranış metrikleri (§4.1, migration 0315). Tamamen deterministik
   * ve AI'dan bağımsız üretilir — burada yalnız OKUNUYOR. Eşik altında
   * kalan metrikler NULL gelir ve prompt'a HİÇ yazılmaz: modele "bilmiyorum"u
   * sayı gibi sunmak, onu uydurmaya davet etmek olurdu.
   */
  try {
    const { data: zeka, error } = await supabase
      .from('user_music_intelligence')
      .select('night_ratio, repeat_intensity, skip_rate, album_orientation, sonic_affinities, musical_paradox')
      .eq('user_id', userId)
      .maybeSingle()

    if (error) throw new Error(error.message)

    const z = zeka as {
      night_ratio?: number | null
      repeat_intensity?: number | null
      skip_rate?: number | null
      album_orientation?: number | null
      sonic_affinities?: string[] | null
      musical_paradox?: string | null
    } | null

    if (z) {
      if (z.night_ratio != null && z.night_ratio >= 0.25) {
        parcalar.push(`${Math.round(z.night_ratio * 100)}% of listening happens late at night (23:00-05:00)`)
      }
      if (z.repeat_intensity != null && z.repeat_intensity >= 0.4) {
        parcalar.push('Tends to replay the same tracks obsessively rather than seeking novelty')
      }
      if (z.skip_rate != null && z.skip_rate >= 0.35) {
        parcalar.push('Skips often — impatient listener, front-load the strongest tracks')
      }
      if (z.album_orientation != null && z.album_orientation >= 0.3) {
        parcalar.push('Listens to albums end to end rather than single tracks')
      }
      if (z.sonic_affinities?.length) {
        parcalar.push(`Sonic affinities: ${z.sonic_affinities.slice(0, 6).join(', ')}`)
      }
      if (z.musical_paradox) parcalar.push(`Musical paradox: ${z.musical_paradox.slice(0, 300)}`)
    }
  } catch (err) {
    void systemLog({
      operation: 'mood_ai_context',
      userId,
      severity: 'warn',
      errorMessage: `muzik zekasi okunamadi: ${err instanceof Error ? err.message : String(err)}`,
    })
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

  /*
   * KATMAN A → KATMAN C bağlantısı (migration 0319).
   * Aday parçalara katalog zenginleştirmesinden tür ve enerji etiketi eklenir.
   * Etiketi olmayan adaya alan EKLENMEZ — boş string hem token harcar hem
   * modele yanlış sinyal verir ("türü yok" ≠ "bilmiyoruz").
   *
   * Hata yutulur: etiketler bir iyileştirmedir, olmazsa kürasyon eskisi gibi
   * başlık+sanatçı ile çalışır.
   */
  try {
    const { data: etiketler, error } = await input.supabase.rpc('catalog_enrichment_for_tracks', {
      p_track_ids: candidates.map((c) => c.id),
    })
    if (error) throw new Error(error.message)

    const harita = new Map<string, { g?: string; e?: string }>()
    for (const satir of (etiketler ?? []) as Array<{
      track_id: string | null
      primary_genre: string | null
      energy_character: string | null
    }>) {
      if (!satir.track_id) continue
      harita.set(satir.track_id, {
        g: satir.primary_genre?.slice(0, 40) || undefined,
        e: satir.energy_character || undefined,
      })
    }

    for (const aday of candidates) {
      const etiket = harita.get(aday.id)
      if (etiket?.g) aday.g = etiket.g
      if (etiket?.e) aday.e = etiket.e
    }
  } catch (err) {
    void systemLog({
      operation: 'mood_ai_context',
      userId: input.userId,
      severity: 'warn',
      errorMessage: `katalog etiketleri okunamadi: ${err instanceof Error ? err.message : String(err)}`,
    })
  }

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
    userId: input.userId,
  }
}
