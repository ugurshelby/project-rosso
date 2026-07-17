import 'server-only'
import { createClient } from '@/lib/supabase/server'
import { systemLog } from '@/lib/observability/logger'
import {
  assembleJourneyNarrative,
  type CareerPreset,
  type JourneySelection,
  type LovePreset,
  type SocialPreset,
  type VibePreset,
} from './narratives'

/**
 * Musical Journey okuma katmanı — YIL BAZLI (2026-07-12).
 *
 * Anlatı motorunun girdisi dinleme verisinden TÜRETİLMEZ — MILESTONES anketiyle
 * SORULUR. Kimsenin kariyerinin "kaotik" mi geçtiğini Spotify verisinden çıkaramayız.
 *
 * ── Yıl bazlı oldu (Efendim bildirdi) ──
 * Eski tablo kullanıcı başına TEK satırdı ama soru "O YIL nasıl geçti?" diyordu.
 * 8,7 yıllık hayat tek cevaba indirgeniyordu → cevaplanamaz bir soru. Artık her
 * VERİ YETERLİ yılın kendi cevabı var (migration 0069).
 *
 * ── Gizli Matris (Efendim kararı 2026-07-11) ──
 * Anket cevapları anlatıda BİREBİR tekrarlanmaz — motor onları edebi metne çevirir.
 * Ama "bunu müziğinden okuduk" diye AÇIK bir iddiada da bulunmayız:
 * yanılsama ≠ yalan.
 */

export interface JourneyEra {
  label: string
  startYear: number
  endYear: number
  title: string
  obsession: { title: string; artist: string; plays: number } | null
}

export interface JourneyArc {
  firstTrack: { title: string; artist: string; playedAt: string }
  /** trackId varsa canlı sorgudan (0088) — kapak gösterilebilir. */
  lastTrack: { title: string; artist: string; playedAt: string; trackId: string | null }
  eras: JourneyEra[]
  biggestShift: { from: string; to: string; year: string } | null
}

/** Kilit durumu — artık ritüelin 5 sabit sorusu üzerinden (2026-07-14, plan §1.2). */
export interface JourneyLockStatus {
  unlocked: boolean
  questionsTotal: number
  questionsAnswered: number
}

export type RitualQuestionKey =
  | 'career_peak' | 'lost_year' | 'found_year' | 'love_year' | 'inward_year'

export interface RitualQuestionState {
  questionKey: RitualQuestionKey
  /** Bir soruya birden fazla yıl seçilebilir (2026-07-14, çoklu-yıl kararı). */
  years: number[]
  answered: boolean
}

/** Tür kırılımı — hero'nun altındaki barlar. */
export interface GenreSlice {
  label: string
  share: number // 0..1
}

/**
 * Bir yılın sinyalleri (migration 0071).
 *
 * Tür artık HERO (sade "Hip-Hop"), dağınıklık ALTINDA kırılım olarak açılır —
 * "Eklektik" sıfatı kaldırıldı (her yıl tekrarlanıp ayırt ediciliğini kaybetmişti).
 */
export interface JourneyYear {
  year: number
  playCount: number
  /** Gerçek dinleme süresi (dakika) — 0103, play_count'un dakikayla karıştırılmasını önler. */
  totalMinutes: number
  trackCount: number
  artistCount: number
  newArtistCount: number
  /** 0..1 — o yıl ilk kez dinlenen sanatçı oranı. Efendim: %95 → %23 (çöküş). */
  discoveryRate: number
  /** Şarkı başına ortalama tekrar. */
  loyalty: number
  /** Baskın tür — HERO. */
  genreLabel: string
  /** Kaç farklı tür dinlendi (dağınıklığın SOMUT hâli — 2023'te 50). */
  genreVariety: number
  /** Baskın türün payı 0..1. */
  dominantShare: number
  /** İlk 6 tür + payları. */
  genreBreakdown: GenreSlice[]
  /** Tür DEĞİŞTİ ve (keşif ≥15 puan düştü VEYA hacim ≥%25 değişti). */
  isBreakpoint: boolean
  topTrack: { title: string; artist: string; plays: number } | null
}

/** Bento mozaiğindeki bir kapak. */
export interface JourneyCover {
  trackId: string
  title: string
  artist: string
  spotifyId: string | null
  plays: number
}

/** Bir yılın anket cevabı (her eksende 1-2 seçim). */
export interface JourneyYearMilestones extends JourneySelection {
  year: number
}

/** Anket sorulacak bir yıl: veri eşiğini geçmiş, cevaplandı mı? */
export interface JourneySurveyYear {
  year: number
  answered: boolean
  playCount: number
}

/**
 * Kilit durumu (2026-07-14, plan §1): ritüelin 5 sabit kategori sorusunun
 * tamamı cevaplanmış mı. Bir kez unlocked=true olunca kalıcı kalır.
 */
export async function getJourneyLockStatus(userId: string): Promise<JourneyLockStatus> {
  const locked: JourneyLockStatus = { unlocked: false, questionsTotal: 5, questionsAnswered: 0 }
  try {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('get_journey_lock_status', {
      p_user_id: userId,
    })
    if (error) throw error
    const row = data?.[0]
    if (!row) return locked
    return {
      unlocked: row.unlocked,
      questionsTotal: row.questions_total,
      questionsAnswered: row.questions_answered,
    }
  } catch (err) {
    // Hata durumunda KİLİTLİ kal — "fail open" güvenlik hatası olurdu.
    void systemLog({
      operation: 'journey_lock',
      userId,
      severity: 'warn',
      errorCode: 'lock_status_failed',
      errorMessage: err instanceof Error ? err.message : String(err),
    })
    return locked
  }
}

/** Ritüelin 5 sorusunun durumu — hangi yıl seçildi, cevaplandı mı. */
export async function getRitualState(userId: string): Promise<RitualQuestionState[]> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('get_ritual_state', { p_user_id: userId })
    if (error) throw error
    return (data ?? []).map((r) => ({
      questionKey: r.question_key as RitualQuestionKey,
      years: r.years ?? [],
      answered: r.answered,
    }))
  } catch (err) {
    void systemLog({
      operation: 'journey_ritual_state',
      userId,
      severity: 'warn',
      errorCode: 'ritual_state_failed',
      errorMessage: err instanceof Error ? err.message : String(err),
    })
    return []
  }
}

interface RawYear {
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
}

/**
 * Yıl bazlı sinyaller (0071). Veri yetersiz yıllar HİÇ dönmez — Efendim'in
 * 2017/2018/2019'u (14 / 0 / 73 dinleme) burada yok.
 */
export async function getJourneyYears(userId: string): Promise<JourneyYear[]> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('get_journey_years', {
      p_user_id: userId,
    })
    if (error) throw error
    return ((data ?? []) as RawYear[]).map((r) => ({
      year: r.year,
      playCount: Number(r.play_count),
      totalMinutes: Number(r.total_minutes),
      trackCount: Number(r.track_count),
      artistCount: Number(r.artist_count),
      newArtistCount: Number(r.new_artist_count),
      discoveryRate: Number(r.discovery_rate),
      loyalty: Number(r.loyalty),
      genreLabel: r.genre_label ?? '',
      genreVariety: Number(r.genre_variety),
      dominantShare: Number(r.dominant_share),
      genreBreakdown: r.genre_breakdown ?? [],
      isBreakpoint: r.is_breakpoint,
      topTrack: r.top_track_title
        ? {
            title: r.top_track_title,
            artist: r.top_track_artist ?? 'Bilinmeyen sanatçı',
            plays: Number(r.top_track_plays ?? 0),
          }
        : null,
    }))
  } catch (err) {
    void systemLog({
      operation: 'journey_years',
      userId,
      severity: 'warn',
      errorCode: 'years_failed',
      errorMessage: err instanceof Error ? err.message : String(err),
    })
    return []
  }
}

/** Bir yılın kapak mozaiği (gerçek kapaklar — 11.659/11.682 şarkı çekilebilir). */
export async function getJourneyYearCovers(
  userId: string,
  year: number,
  limit = 20,
): Promise<JourneyCover[]> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('get_journey_year_covers', {
      p_user_id: userId,
      p_year: year,
      p_limit: limit,
    })
    if (error) throw error
    return ((data ?? []) as {
      track_id: string
      title: string
      artist: string | null
      spotify_id: string | null
      plays: number
    }[]).map((r) => ({
      trackId: r.track_id,
      title: r.title,
      artist: r.artist ?? 'Bilinmeyen sanatçı',
      spotifyId: r.spotify_id,
      plays: Number(r.plays),
    }))
  } catch (err) {
    void systemLog({
      operation: 'journey_covers',
      userId,
      severity: 'warn',
      errorCode: 'covers_failed',
      errorMessage: err instanceof Error ? err.message : String(err),
    })
    return []
  }
}

/**
 * Anket sorulacak yıllar + hangileri cevaplanmış.
 *
 * Yalnız VERİ YETERLİ yıllar döner (>=500 dinleme, >=3 aktif ay). Efendim'in
 * 2018'i hiç dinleme içermiyor — olmayan verinin üstüne soru sorulmaz.
 */
export async function getJourneySurveyState(
  userId: string,
): Promise<JourneySurveyYear[]> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('get_journey_survey_state', {
      p_user_id: userId,
    })
    if (error) throw error
    return (data ?? []).map((r: { year: number; answered: boolean; play_count: number }) => ({
      year: r.year,
      answered: r.answered,
      playCount: Number(r.play_count),
    }))
  } catch (err) {
    void systemLog({
      operation: 'journey_survey_state',
      userId,
      severity: 'warn',
      errorCode: 'survey_state_failed',
      errorMessage: err instanceof Error ? err.message : String(err),
    })
    return []
  }
}

/** Tüm yılların anket cevapları (yıl → seçimler). Cevaplanmamış yıl listede olmaz. */
export async function getJourneyMilestones(
  userId: string,
): Promise<JourneyYearMilestones[]> {
  try {
    const supabase = await createClient()
    const { data } = await supabase
      .from('journey_year_milestones')
      .select('year, career, love, social, vibe')
      .eq('user_id', userId)
      .order('year')
    if (!data) return []
    return data.map((d) => ({
      year: d.year as number,
      career: d.career as CareerPreset[],
      love: d.love as LovePreset[],
      social: d.social as SocialPreset[],
      vibe: d.vibe as VibePreset[],
    }))
  } catch (err) {
    void systemLog({
      operation: 'journey_milestones',
      userId,
      severity: 'warn',
      errorCode: 'milestones_read_failed',
      errorMessage: err instanceof Error ? err.message : String(err),
    })
    return []
  }
}

/** Kronolojik akış + zevk evrimi + dönem obsesyonları (§10.1). */
export async function getJourneyArc(userId: string): Promise<JourneyArc | null> {
  try {
    const supabase = await createClient()

    // Kayıtlı arc'ı oku; yoksa üret (ilk ziyaret).
    const { data: existing } = await supabase
      .from('journey_arc')
      .select('payload')
      .eq('user_id', userId)
      .maybeSingle()

    let payload = existing?.payload as Record<string, unknown> | undefined

    if (!payload) {
      const { data: built, error } = await supabase.rpc('build_journey_arc', {
        p_user_id: userId,
      })
      if (error) throw error
      payload = (built as Record<string, unknown>) ?? undefined
    }

    if (!payload) return null // hiç dinleme yok — uydurma arc üretmeyiz
    const arc = mapArc(payload)
    if (!arc) return null

    // "Bugün" kartı (last_track) arc cache'inden BAĞIMSIZ, her zaman taze
    // (2026-07-14, Efendim: 11 Temmuz'dan kalma şarkı görünüyordu — cache
    // yalnız satır yokken yeniden üretiliyordu). Hata olursa cache'teki
    // (bayat ama en azından mevcut) değere sessizce düşülür.
    try {
      const { data: live, error: liveErr } = await supabase.rpc('get_journey_last_played', {
        p_user_id: userId,
      })
      if (liveErr) throw liveErr
      const row = live?.[0]
      if (row) {
        arc.lastTrack = {
          title: row.title,
          artist: row.artist ?? 'Bilinmeyen sanatçı',
          playedAt: row.played_at,
          trackId: row.track_id,
        }
      }
    } catch {
      // sessiz düşüş — arc.lastTrack zaten cache'ten dolu
    }

    return arc
  } catch (err) {
    void systemLog({
      operation: 'journey_arc',
      userId,
      severity: 'warn',
      errorCode: 'arc_failed',
      errorMessage: err instanceof Error ? err.message : String(err),
    })
    return null
  }
}

interface RawTrack { title?: string; artist?: string; played_at?: string; plays?: number }
interface RawEra {
  label?: string
  start_year?: number
  end_year?: number
  title?: string
  obsession?: RawTrack | null
}

function mapArc(p: Record<string, unknown>): JourneyArc | null {
  const first = p.first_track as RawTrack | undefined
  const last = p.last_track as RawTrack | undefined
  if (!first?.title || !last?.title) return null

  const rawEras = (p.eras as RawEra[] | undefined) ?? []
  const shift = p.biggest_shift as { from?: string; to?: string; year?: string } | null

  return {
    firstTrack: {
      title: first.title,
      artist: first.artist ?? 'Bilinmeyen sanatçı',
      playedAt: first.played_at ?? '',
    },
    lastTrack: {
      title: last.title ?? '',
      artist: last.artist ?? 'Bilinmeyen sanatçı',
      playedAt: last.played_at ?? '',
      trackId: null,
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
  }
}

/**
 * Her yılın anlatısı (yıl → metin). Cevaplanmamış yıl için metin ÜRETİLMEZ —
 * uydurma anlatı yazmayız.
 */
export async function getJourneyNarratives(
  userId: string,
): Promise<Map<number, string>> {
  const answers = await getJourneyMilestones(userId)
  const out = new Map<number, string>()
  for (const a of answers) {
    try {
      // blendSeed = yıl: aynı kullanıcının farklı yılları farklı bağlaç seçer
      // ("Aynı zamanda" tekrarını önler, 2026-07-14 plan §0 Karar #2).
      out.set(a.year, assembleJourneyNarrative(a, a.year).narrative)
    } catch (err) {
      // Motorun tanımadığı bir preset DB'ye girmiş → sessizce yutmayız.
      // (DB CHECK bunu engellemeli; buraya düşerse sözleşme kırılmış demektir.)
      void systemLog({
        operation: 'journey_narrative',
        userId,
        severity: 'error',
        errorCode: 'unknown_preset',
        errorMessage: err instanceof Error ? err.message : String(err),
      })
    }
  }
  return out
}
