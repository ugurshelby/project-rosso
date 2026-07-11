import 'server-only'
import { createClient } from '@/lib/supabase/server'
import { systemLog } from '@/lib/observability/logger'
import {
  assembleJourneyNarrative,
  type CareerPreset,
  type LovePreset,
  type SocialPreset,
  type VibePreset,
} from './narratives'

/**
 * FAZ R6 — Musical Journey okuma katmanı.
 *
 * Anlatı motoru (24 modül → 256 kombinasyon) burada gerçek veriye bağlanır.
 * Girdisi dinleme verisinden TÜRETİLMEZ — MILESTONES anketiyle sorulur
 * (rosso-recap-module.md §5.1). Kimsenin kariyerinin "kaotik" mi geçtiğini
 * Spotify verisinden çıkaramayız.
 *
 * ── Gizli Matris (§5.3, Efendim kararı 2026-07-11) ──
 * Anket cevapları anlatıda BİREBİR tekrarlanmaz — motor onları edebi metne
 * çevirir. Sihir korunur. Ama hiçbir yerde "bunu müziğinden okuduk" diye AÇIK
 * bir iddiada da bulunmayız: yanılsama ≠ yalan. Anket cevaplarının saklandığı
 * gizlilik metninde beyan edilir.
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
  lastTrack: { title: string; artist: string; playedAt: string }
  eras: JourneyEra[]
  biggestShift: { from: string; to: string; year: string } | null
}

export interface JourneyLockStatus {
  unlocked: boolean
  yearlyTotal: number
  yearlyViewed: number
  milestonesAnswered: boolean
}

export interface JourneyMilestones {
  career: CareerPreset
  love: LovePreset
  social: SocialPreset
  vibe: VibePreset
}

/** Kilit durumu (§5.2): sahip olunan TÜM yıllık recap'ler izlendi + anket cevaplandı. */
export async function getJourneyLockStatus(userId: string): Promise<JourneyLockStatus> {
  const locked: JourneyLockStatus = {
    unlocked: false,
    yearlyTotal: 0,
    yearlyViewed: 0,
    milestonesAnswered: false,
  }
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
      yearlyTotal: row.yearly_total,
      yearlyViewed: row.yearly_viewed,
      milestonesAnswered: row.milestones_answered,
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

/** Anket cevapları. Yoksa null (anlatı üretilemez). */
export async function getJourneyMilestones(
  userId: string,
): Promise<JourneyMilestones | null> {
  try {
    const supabase = await createClient()
    const { data } = await supabase
      .from('journey_milestones')
      .select('career, love, social, vibe')
      .eq('user_id', userId)
      .maybeSingle()
    if (!data) return null
    return {
      career: data.career as CareerPreset,
      love: data.love as LovePreset,
      social: data.social as SocialPreset,
      vibe: data.vibe as VibePreset,
    }
  } catch (err) {
    void systemLog({
      operation: 'journey_milestones',
      userId,
      severity: 'warn',
      errorCode: 'milestones_read_failed',
      errorMessage: err instanceof Error ? err.message : String(err),
    })
    return null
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
    return mapArc(payload)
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
 * Anketten anlatı üretir (256 kombinasyondan biri).
 * Anket cevaplanmamışsa null — uydurma anlatı yazmayız.
 */
export async function getJourneyNarrativeText(userId: string): Promise<string | null> {
  const m = await getJourneyMilestones(userId)
  if (!m) return null
  return assembleJourneyNarrative(m.career, m.love, m.social, m.vibe).narrative
}
