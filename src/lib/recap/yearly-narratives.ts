import type {
  RecapYearSignatureCandidates,
  RecapYearMonthlyGenre,
  RecapYearPersonality,
} from './read'

/**
 * Yıllık Recap — TS tarafı VERİ motorları (2026-07-15).
 *
 * FAZ C (2026-07-19, big-changes.md): şablon-cümle üreten tüm fonksiyonlar
 * kaldırıldı (describeListeningJourney, buildYearStorySegments,
 * buildPersonalityExplanation, buildOneSentence*). Geriye yalnız ÖLÇÜM ve
 * SEÇİM motorları kaldı — eşik-bazlı an seçimi, etiket hesabı, ay→segment
 * dönüşümü. Kural: veriyi doğrudan gösteren kalır, yorum cümlesi gider.
 */

// ─────────────────────────────────────────────────────────────────────────
// Signature Moment — öncelik sıralı, İLK eşik-geçen aday gösterilir
// (Efendim kararı: z-score/normalize YOK, basit sıralı kural).
// ─────────────────────────────────────────────────────────────────────────

export interface SignatureMoment {
  kind: 'streak' | 'peak_day' | 'discovery' | 'repeat_track' | 'peak_hour' | 'genre_variety'
  headline: string
  detail: string
}

const SIGNATURE_THRESHOLDS = {
  streakDays: 14,
  peakDayMinutes: 300,
  peakMonthNewArtists: 20,
  repeatedTrackPlays: 50,
  peakHourMinutes: 400,
  genreVarietyDay: 10,
} as const

/**
 * Öncelik sırası (spec §B.12): streak → peak day → keşif → tekrar → saat → çeşitlilik.
 * Eşiği geçen İLK aday gösterilir — kullanıcı iki rekor değil, tek "imza an" görür.
 */
export function pickSignatureMoment(c: RecapYearSignatureCandidates): SignatureMoment | null {
  if (c.longest_streak_days >= SIGNATURE_THRESHOLDS.streakDays) {
    return {
      kind: 'streak',
      headline: `${c.longest_streak_days} gün üst üste müzik dinledin.`,
      detail: 'Yılın en uzun kesintisiz dinleme serin.',
    }
  }
  if (c.peak_day_minutes != null && c.peak_day_minutes >= SIGNATURE_THRESHOLDS.peakDayMinutes) {
    return {
      kind: 'peak_day',
      headline: `Bir günde ${c.peak_day_minutes} dakika dinledin.`,
      detail: 'Yılın en yoğun tek günü.',
    }
  }
  if (c.peak_month_new_artists >= SIGNATURE_THRESHOLDS.peakMonthNewArtists) {
    return {
      kind: 'discovery',
      headline: `Bir ayda ${c.peak_month_new_artists} yeni sanatçı keşfettin.`,
      detail: 'Yılın en keşif dolu ayı.',
    }
  }
  if (
    c.most_repeated_track_plays != null &&
    c.most_repeated_track_plays >= SIGNATURE_THRESHOLDS.repeatedTrackPlays &&
    c.most_repeated_track_title
  ) {
    return {
      kind: 'repeat_track',
      headline: `"${c.most_repeated_track_title}" şarkısını ${c.most_repeated_track_plays} kez dinledin.`,
      detail: c.most_repeated_track_artist ? `${c.most_repeated_track_artist} — yılın takıntın.` : 'Yılın takıntın.',
    }
  }
  if (c.peak_hour_minutes != null && c.peak_hour_minutes >= SIGNATURE_THRESHOLDS.peakHourMinutes && c.peak_hour != null) {
    return {
      kind: 'peak_hour',
      headline: `Saat ${String(c.peak_hour).padStart(2, '0')}:00 senin en yoğun saatin oldu.`,
      detail: 'Yıl boyunca bu saatte en çok dinledin.',
    }
  }
  if (c.max_genre_variety_day >= SIGNATURE_THRESHOLDS.genreVarietyDay) {
    return {
      kind: 'genre_variety',
      headline: `Tek bir günde ${c.max_genre_variety_day} farklı tür dinledin.`,
      detail: 'Yılın en çeşitli günü.',
    }
  }
  return null
}

// ─────────────────────────────────────────────────────────────────────────
// Music Personality — v1 kapsamı 4 ölçülebilir etiket (spec §C.2, canlı
// testte bulundu: Album Explorer/Mainstream-Offbeat verisi yok — tracks.album
// %100 boş, mainstream_ness NULL. İkisi de v1'de KULLANILMAZ, veri gelince eklenir).
// ─────────────────────────────────────────────────────────────────────────

export type PersonalityTag = 'night_owl' | 'explorer' | 'repeat_listener' | 'genre_hopper'

export interface PersonalityResult {
  tag: PersonalityTag
  label: string
}

const PERSONALITY_LABELS: Record<PersonalityTag, string> = {
  night_owl: 'Gece Kuşu',
  explorer: 'Kaşif',
  repeat_listener: 'Sadık Dinleyici',
  genre_hopper: 'Tür Gezgini',
}

/**
 * 4 etiketten en baskın olanı(lar)ı döner — skor bazlı, en yüksek 4'e kadar
 * (spec "en baskın 4'ü göster" diyordu, ama v1 zaten 4 etiketlik havuzda —
 * hepsi eşiği geçerse hepsi gösterilir, geçmezse boş liste).
 */
export function computePersonalityTags(p: RecapYearPersonality): PersonalityResult[] {
  const tags: PersonalityResult[] = []
  if (p.is_night_owl === true) tags.push({ tag: 'night_owl', label: PERSONALITY_LABELS.night_owl })
  if (p.exploration_rate != null && p.exploration_rate >= 0.3) {
    tags.push({ tag: 'explorer', label: PERSONALITY_LABELS.explorer })
  }
  if (p.exploration_rate != null && p.exploration_rate <= 0.15) {
    tags.push({ tag: 'repeat_listener', label: PERSONALITY_LABELS.repeat_listener })
  }
  if (p.entropy != null && p.entropy >= 2.0) {
    tags.push({ tag: 'genre_hopper', label: PERSONALITY_LABELS.genre_hopper })
  }
  return tags
}

// ─────────────────────────────────────────────────────────────────────────
// Listening Journey — ardışık aynı-dominant-tür ayları TEK döneme birleştirir
// (build_journey_arc'taki gaps-and-islands tekniğiyle aynı mantık, migration 0066).
// ─────────────────────────────────────────────────────────────────────────

export interface ListeningJourneySegment {
  genre: string
  startMonth: number
  endMonth: number
}

export function buildListeningJourneySegments(monthlyGenres: RecapYearMonthlyGenre[]): ListeningJourneySegment[] {
  const sorted = [...monthlyGenres].sort((a, b) => a.month - b.month)
  const segments: ListeningJourneySegment[] = []
  for (const m of sorted) {
    const last = segments[segments.length - 1]
    if (last && last.genre === m.dominant_genre && last.endMonth === m.month - 1) {
      last.endMonth = m.month
    } else {
      segments.push({ genre: m.dominant_genre, startMonth: m.month, endMonth: m.month })
    }
  }
  return segments
}
