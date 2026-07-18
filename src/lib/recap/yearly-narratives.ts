import type {
  RecapYearSignatureCandidates,
  RecapYearMonthlyGenre,
  RecapYearPersonality,
  RecapYearDiscovery,
  RecapGenre,
} from './read'

/**
 * Yıllık Recap v2 — TS tarafı şablon motorları (2026-07-15, spec:
 * docs/vision/yillik-recap-14-kart-spec.md). AI yok, hepsi deterministik
 * kurallar. SQL yalnızca ham sinyalleri hesaplar (0091/0092), metin
 * kurulumu burada.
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

/**
 * Kimlik kartının altındaki açıklama metni (spec §B.11, 2026-07-18 Efendim:
 * "bu kimliğin neden verildiğini... kısa ve doğal bir dille anlatabilir").
 * Kural-tabanlı — en güçlü tag'e (tags[0]) göre şablon havuzundan seçim,
 * mevcut personality verisinden sayısal gerekçe enjekte edilir
 * (buildOneSentenceSummary'nin şablon+doldurma deseniyle aynı).
 */
export function buildPersonalityExplanation(
  tags: PersonalityResult[],
  personality: RecapYearPersonality | null,
): string {
  if (tags.length === 0) return 'Bu yıl dinleme alışkanlıkların henüz net bir kimliğe oturmadı.'

  const primary = tags[0]!
  switch (primary.tag) {
    case 'night_owl': {
      const pct = personality?.night_pct != null ? Math.round(personality.night_pct * 100) : null
      return pct !== null
        ? `Geceleri daha çok dinliyorsun — dinlemelerinin %${pct}'i gece saatlerinde gerçekleşti.`
        : 'Geceleri gündüzden daha çok müzik dinledin.'
    }
    case 'explorer': {
      const pct = personality?.exploration_rate != null ? Math.round(personality.exploration_rate * 100) : null
      return pct !== null
        ? `Yeni sesler peşinde koştun — dinlediklerinin %${pct}'i senin için ilk kezdi.`
        : 'Yeni sanatçı ve şarkıları keşfetmekten çekinmedin.'
    }
    case 'repeat_listener':
      return 'Sevdiğin şarkılara sadık kaldın — aynı parçaları tekrar tekrar dinledin.'
    case 'genre_hopper':
      return 'Tek bir türe bağlı kalmadın — yıl boyunca birçok farklı tür arasında gezindin.'
    default:
      return 'Bu yıl kendi dinleme ritmini oluşturdun.'
  }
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

const MONTH_NAMES_TR = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
]

/** "En uzun süre X döneminde kaldın" / birden fazla eşit-uzun segment varsa en son olanı seçer. */
export function describeListeningJourney(segments: ListeningJourneySegment[]): string {
  if (segments.length === 0) return 'Bu yıl için yeterli tür verisi yok.'
  if (segments.length === 1) return `Yıl boyunca en istikrarlı türün ${segments[0]!.genre} oldu.`

  let longest = segments[0]!
  for (const s of segments) {
    const len = s.endMonth - s.startMonth
    const longestLen = longest.endMonth - longest.startMonth
    if (len >= longestLen) longest = s
  }
  const span = longest.endMonth - longest.startMonth
  if (span === 0) {
    return `${MONTH_NAMES_TR[longest.startMonth - 1]} ayında en çok ${longest.genre} dinledin.`
  }
  return `En uzun süre ${longest.genre} döneminde kaldın (${MONTH_NAMES_TR[longest.startMonth - 1]}–${MONTH_NAMES_TR[longest.endMonth - 1]}).`
}

// ─────────────────────────────────────────────────────────────────────────
// Yılın Hikâyesi — kural-tabanlı 3-4 cümlelik özet (spec §B.2).
// ─────────────────────────────────────────────────────────────────────────

/** Vurgulanabilir metin parçası — tür adı/sayı ayrı stille render edilir. */
export interface TextSegment {
  type: 'text' | 'genre' | 'number'
  value: string
}

/**
 * `buildYearStory` ile aynı içerik, ama her cümle ayrı bir dizi olarak
 * (2026-07-18, Efendim: "sayfanın geneline daha doğal ve dengeli biçimde
 * dağıtılmalı" — tek blok yerine 2-3 ayrı paragraf) ve tür adı/sayısal
 * değerler vurgulanabilir segment'lere ayrılmış olarak döner.
 */
export function buildYearStorySegments(params: {
  personality: RecapYearPersonality | null
  segments: ListeningJourneySegment[]
  discovery: RecapYearDiscovery | null
}): TextSegment[][] {
  const { personality, segments, discovery } = params
  const sentences: TextSegment[][] = []

  if (personality?.is_night_owl === true) {
    sentences.push([{ type: 'text', value: 'Bu yıl en çok geceleri müzik dinledin.' }])
  } else if (personality?.exploration_rate != null && personality.exploration_rate >= 0.3) {
    sentences.push([{ type: 'text', value: 'Bu yıl yeni sesler peşinde koştun.' }])
  } else {
    sentences.push([{ type: 'text', value: 'Bu yıl kendi ritmini buldun.' }])
  }

  if (segments.length >= 2) {
    const first = segments[0]!
    const last = segments[segments.length - 1]!
    if (first.genre !== last.genre) {
      sentences.push([
        { type: 'text', value: 'Yılın ilk yarısında ' },
        { type: 'genre', value: first.genre },
        { type: 'text', value: ' ağırlıklı ilerledin, sonra ' },
        { type: 'genre', value: last.genre },
        { type: 'text', value: "'a yöneldin." },
      ])
    } else {
      sentences.push([
        { type: 'text', value: 'Yıl boyunca ' },
        { type: 'genre', value: first.genre },
        { type: 'text', value: ' sana eşlik etti.' },
      ])
    }
  } else if (segments.length === 1) {
    sentences.push([
      { type: 'text', value: 'Yıl boyunca ' },
      { type: 'genre', value: segments[0]!.genre },
      { type: 'text', value: ' sana eşlik etti.' },
    ])
  }

  if (discovery && discovery.new_artist_count > 0) {
    sentences.push([
      { type: 'number', value: String(discovery.new_artist_count) },
      { type: 'text', value: ' yeni sanatçı keşfettin.' },
    ])
  }

  return sentences
}

// ─────────────────────────────────────────────────────────────────────────
// Your Year in One Sentence — şablon havuzu + doldurma (spec §B.13).
// ─────────────────────────────────────────────────────────────────────────

interface OneSentenceFields {
  dominantGenre: string
  secondGenre: string
  hourWord: string
  explorationWord: string
  topArtist: string
}

const ONE_SENTENCE_TEMPLATES: ReadonlyArray<(f: OneSentenceFields) => string> = [
  (f) => `${f.hourWord} boyunca ${f.dominantGenre} ile geçen, ${f.explorationWord} bir yıl.`,
  (f) => `Bu yıl ${f.dominantGenre} senin imzan olurken, ${f.secondGenre} yolculuğuna eşlik etti.`,
  (f) => `${f.topArtist} ve ${f.dominantGenre} ile şekillenen unutulmaz bir yıl.`,
]

/** Aynı 3 şablon, tür adlarının vurgulanabilir segment'lere ayrıldığı hâli. */
const ONE_SENTENCE_SEGMENT_TEMPLATES: ReadonlyArray<(f: OneSentenceFields) => TextSegment[]> = [
  (f) => [
    { type: 'text', value: `${f.hourWord} boyunca ` },
    { type: 'genre', value: f.dominantGenre },
    { type: 'text', value: ` ile geçen, ${f.explorationWord} bir yıl.` },
  ],
  (f) => [
    { type: 'text', value: 'Bu yıl ' },
    { type: 'genre', value: f.dominantGenre },
    { type: 'text', value: ' senin imzan olurken, ' },
    { type: 'genre', value: f.secondGenre },
    { type: 'text', value: ' yolculuğuna eşlik etti.' },
  ],
  (f) => [
    { type: 'text', value: `${f.topArtist} ve ` },
    { type: 'genre', value: f.dominantGenre },
    { type: 'text', value: ' ile şekillenen unutulmaz bir yıl.' },
  ],
]

function buildOneSentenceFields(params: {
  dominantGenre: string | null
  secondGenre: string | null
  isNightOwl: boolean | null
  explorationRate: number | null
  topArtist: string | null
}): OneSentenceFields {
  const { dominantGenre, secondGenre, isNightOwl, explorationRate, topArtist } = params
  return {
    dominantGenre: dominantGenre ?? 'müzik',
    secondGenre: secondGenre ?? dominantGenre ?? 'müzik',
    hourWord: isNightOwl ? 'Geceler' : 'Gündüzler',
    explorationWord: explorationRate != null && explorationRate >= 0.3 ? 'keşif dolu' : 'sakin',
    topArtist: topArtist ?? 'favori sanatçın',
  }
}

export function buildOneSentenceSummary(params: {
  dominantGenre: string | null
  secondGenre: string | null
  isNightOwl: boolean | null
  explorationRate: number | null
  topArtist: string | null
  seed: number
}): string {
  const fields = buildOneSentenceFields(params)
  const idx = params.seed % ONE_SENTENCE_TEMPLATES.length
  const template = ONE_SENTENCE_TEMPLATES[idx]!
  return template(fields)
}

/**
 * `buildOneSentenceSummary` ile aynı içerik, tür adları vurgulanabilir
 * segment'lere ayrılmış olarak (2026-07-18, Efendim: "tür isimleri kendi
 * resmi renkleriyle vurgulanmalı").
 */
export function buildOneSentenceSegments(params: {
  dominantGenre: string | null
  secondGenre: string | null
  isNightOwl: boolean | null
  explorationRate: number | null
  topArtist: string | null
  seed: number
}): TextSegment[] {
  const fields = buildOneSentenceFields(params)
  const idx = params.seed % ONE_SENTENCE_SEGMENT_TEMPLATES.length
  const template = ONE_SENTENCE_SEGMENT_TEMPLATES[idx]!
  return template(fields)
}

/** genre_distribution'dan ikinci en baskın türü çeker (birinci hariç). */
export function secondDominantGenre(genres: RecapGenre[]): string | null {
  return genres[1]?.genre ?? null
}
