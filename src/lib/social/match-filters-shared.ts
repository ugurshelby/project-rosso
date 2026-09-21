import { z } from 'zod'

// ---------------------------------------------------------------------------
// Eşleşme filtreleri — client + server ortak sözleşme ('use server' DEĞİL).
// Efendim kararı (2026-09-20): yaş aralığı, cinsiyet tercihi ve "aynı şehir"
// filtreleri kullanıcının KENDİ seçimidir; varsayılan hepsi KAPALI (boş).
// DB'de aynı kurallar set_match_filters RPC'sinde de doğrulanır (0324).
// ---------------------------------------------------------------------------

export const MIN_AGE = 18
export const MAX_AGE = 99

export const GENDER_PREF_OPTIONS = [
  { value: 'female', label: 'Women' },
  { value: 'male', label: 'Men' },
  { value: 'non-binary', label: 'Non-binary' },
] as const

export type GenderPrefValue = (typeof GENDER_PREF_OPTIONS)[number]['value']

export interface MatchFilters {
  /** null = alt sınır yok. */
  ageMin: number | null
  /** null = üst sınır yok. */
  ageMax: number | null
  sameCityOnly: boolean
  /** Boş = herkes. */
  genderPref: GenderPrefValue[]
  /** Kullanıcının profil şehri; yoksa "aynı şehir" seçilemez. */
  city: string | null
}

export const EMPTY_FILTERS: MatchFilters = {
  ageMin: null,
  ageMax: null,
  sameCityOnly: false,
  genderPref: [],
  city: null,
}

export const matchFiltersInputSchema = z
  .object({
    ageMin: z.number().int().min(MIN_AGE).max(MAX_AGE).nullable(),
    ageMax: z.number().int().min(MIN_AGE).max(MAX_AGE).nullable(),
    sameCityOnly: z.boolean(),
    genderPref: z.array(z.enum(['female', 'male', 'non-binary'])).max(3),
  })
  .refine((v) => v.ageMin === null || v.ageMax === null || v.ageMin <= v.ageMax, {
    message: 'The minimum age can’t be above the maximum.',
    path: ['ageMin'],
  })

export type MatchFiltersInput = z.infer<typeof matchFiltersInputSchema>

/** RPC'den gelen ham jsonb'yi güvenli tipe çevirir; bozuk alan → varsayılan. */
export function parseMatchFilters(raw: unknown): MatchFilters {
  if (!raw || typeof raw !== 'object') return EMPTY_FILTERS
  const r = raw as Record<string, unknown>
  const yas = (v: unknown) =>
    typeof v === 'number' && Number.isInteger(v) && v >= MIN_AGE && v <= MAX_AGE ? v : null
  const gecerli = new Set<string>(GENDER_PREF_OPTIONS.map((o) => o.value))
  return {
    ageMin: yas(r.age_min),
    ageMax: yas(r.age_max),
    sameCityOnly: r.same_city_only === true,
    genderPref: Array.isArray(r.gender_pref)
      ? (r.gender_pref.filter((g): g is GenderPrefValue => typeof g === 'string' && gecerli.has(g)))
      : [],
    city: typeof r.city === 'string' && r.city.trim() ? r.city : null,
  }
}

/** Kaç filtre açık? (Filtre düğmesindeki rozet için.) */
export function activeFilterCount(f: Pick<MatchFilters, 'ageMin' | 'ageMax' | 'sameCityOnly' | 'genderPref'>): number {
  let n = 0
  if (f.ageMin !== null || f.ageMax !== null) n += 1
  if (f.sameCityOnly) n += 1
  if (f.genderPref.length > 0) n += 1
  return n
}

/** "24 – 35", "30+", "up to 28" — yaş aralığının okunur özeti. */
export function ageRangeLabel(min: number | null, max: number | null): string {
  if (min === null && max === null) return 'Any age'
  if (min !== null && max !== null) return `${min} – ${max}`
  if (min !== null) return `${min}+`
  return `Up to ${max}`
}
