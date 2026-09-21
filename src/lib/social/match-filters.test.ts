import { describe, expect, it, vi, beforeEach } from 'vitest'

vi.mock('@/lib/auth', () => ({ requireAuth: async () => ({ id: 'u1' }) }))

let rpcSonuc: { error: { message: string } | null } = { error: null }
const rpcCagrilari: Array<[string, unknown]> = []
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    rpc: async (ad: string, arg: unknown) => {
      rpcCagrilari.push([ad, arg])
      return rpcSonuc
    },
  }),
}))

import {
  EMPTY_FILTERS,
  activeFilterCount,
  ageRangeLabel,
  matchFiltersInputSchema,
  parseMatchFilters,
} from './match-filters-shared'
import { saveMatchFilters } from './match-filters-actions'

beforeEach(() => {
  rpcSonuc = { error: null }
  rpcCagrilari.length = 0
})

describe('parseMatchFilters', () => {
  it('bozuk / boş girdi → hepsi kapalı varsayılan', () => {
    expect(parseMatchFilters(null)).toEqual(EMPTY_FILTERS)
    expect(parseMatchFilters('x')).toEqual(EMPTY_FILTERS)
  })

  it('geçerli gövdeyi okur, geçersiz alanı düşürür', () => {
    expect(
      parseMatchFilters({
        age_min: 24,
        age_max: 200,
        same_city_only: true,
        gender_pref: ['female', 'alien'],
        city: 'Ankara',
      }),
    ).toEqual({ ageMin: 24, ageMax: null, sameCityOnly: true, genderPref: ['female'], city: 'Ankara' })
  })
})

describe('activeFilterCount / ageRangeLabel', () => {
  it('yaş, şehir ve cinsiyet birer filtre sayılır', () => {
    expect(activeFilterCount(EMPTY_FILTERS)).toBe(0)
    expect(
      activeFilterCount({ ageMin: 20, ageMax: 30, sameCityOnly: true, genderPref: ['male'] }),
    ).toBe(3)
  })

  it('yaş aralığı okunur özet', () => {
    expect(ageRangeLabel(null, null)).toBe('Any age')
    expect(ageRangeLabel(24, 35)).toBe('24 – 35')
    expect(ageRangeLabel(30, null)).toBe('30+')
    expect(ageRangeLabel(null, 28)).toBe('Up to 28')
  })
})

describe('matchFiltersInputSchema', () => {
  const temel = { ageMin: null, ageMax: null, sameCityOnly: false, genderPref: [] as string[] }

  it('18 altını ve alt>üst aralığını reddeder', () => {
    expect(matchFiltersInputSchema.safeParse({ ...temel, ageMin: 17 }).success).toBe(false)
    expect(matchFiltersInputSchema.safeParse({ ...temel, ageMin: 40, ageMax: 30 }).success).toBe(false)
  })

  it('bilinmeyen cinsiyet değerini reddeder', () => {
    expect(matchFiltersInputSchema.safeParse({ ...temel, genderPref: ['x'] }).success).toBe(false)
  })
})

describe('saveMatchFilters', () => {
  it('geçerli girdiyi RPC parametrelerine çevirir', async () => {
    const res = await saveMatchFilters({ ageMin: 22, ageMax: null, sameCityOnly: true, genderPref: ['female'] })
    expect(res).toEqual({ ok: true, data: undefined })
    expect(rpcCagrilari).toEqual([
      ['set_match_filters', { p_age_min: 22, p_age_max: null, p_same_city: true, p_gender_pref: ['female'] }],
    ])
  })

  it('geçersiz girdide RPC çağrılmaz', async () => {
    const res = await saveMatchFilters({ ageMin: 50, ageMax: 20, sameCityOnly: false, genderPref: [] })
    expect(res.ok).toBe(false)
    expect(rpcCagrilari).toEqual([])
  })

  it('DB "city_missing" hatasını anlaşılır mesaja çevirir', async () => {
    rpcSonuc = { error: { message: 'city_missing' } }
    const res = await saveMatchFilters({ ageMin: null, ageMax: null, sameCityOnly: true, genderPref: [] })
    expect(res).toEqual({ ok: false, error: 'Add a city to your profile to match within your city.' })
  })

  it('bilinmeyen DB hatasında ham mesajı sızdırmaz', async () => {
    rpcSonuc = { error: { message: 'relation "x" does not exist' } }
    const res = await saveMatchFilters({ ageMin: null, ageMax: null, sameCityOnly: false, genderPref: [] })
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.error).not.toContain('relation')
  })
})
