import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('server-only', () => ({}))

const maybeSingle = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    from: () => ({ select: () => ({ maybeSingle }) }),
  })),
}))

import { getMatchFilters, EMPTY_MATCH_FILTERS } from './match-filters'

/**
 * Plan 10 FAZ 7 — filtre okuma katmanı.
 *
 * ⚠ Sözleşme (ölçüldü 2026-08-06): `build_match_batch` ve `get_suggestions`
 * "satır yoksa no-op" davranışında — filtre kaydı olmayan kullanıcıda hiçbir
 * daraltma uygulanmaz. Bu katman aynı davranışı yansıtmalı; `null` yerine
 * yanlışlıkla `0` dönerse yaş filtresi "0 yaş ve üstü" olur ve sessizce
 * herkesi eler/geçirir.
 *
 * ⚠ Efendim'in kararı (2026-08-06): TEST profilleri filtre kullanmaz (Efendim
 * onları görebilsin), ama Efendim'in kendi filtresi çalışmalı. Yani bu
 * katmanın "filtre yok" hâli en sık kullanılan yol.
 */

beforeEach(() => {
  vi.clearAllMocks()
})

describe('getMatchFilters', () => {
  it('satır yoksa filtre KAPALI döner (motorun no-op davranışı)', async () => {
    maybeSingle.mockResolvedValue({ data: null })
    expect(await getMatchFilters()).toEqual(EMPTY_MATCH_FILTERS)
  })

  it('boş varsayılanda yaş sınırı null — 0 DEĞİL', async () => {
    // ⚠ 0 dönerse `date_part('year', age(...)) >= 0` her zaman doğru olur ve
    // filtre sessizce "açık" sayılır. null olmalı ki SQL koşulu atlansın.
    maybeSingle.mockResolvedValue({ data: null })
    const f = await getMatchFilters()
    expect(f.ageMin).toBeNull()
    expect(f.ageMax).toBeNull()
    expect(f.sameCityOnly).toBe(false)
  })

  it('dolu satırı olduğu gibi taşır', async () => {
    maybeSingle.mockResolvedValue({
      data: {
        age_min: 19,
        age_max: 26,
        same_city_only: true,
        interest_keys: ['production', 'coding'],
        desired_partner_interests: ['concerts'],
      },
    })
    expect(await getMatchFilters()).toEqual({
      ageMin: 19,
      ageMax: 26,
      sameCityOnly: true,
      interestKeys: ['production', 'coding'],
      desiredPartnerInterests: ['concerts'],
    })
  })

  it('null dizi alanları boş diziye düşer (UI .map() patlamasın)', async () => {
    maybeSingle.mockResolvedValue({
      data: {
        age_min: null,
        age_max: null,
        same_city_only: false,
        interest_keys: null,
        desired_partner_interests: null,
      },
    })
    const f = await getMatchFilters()
    expect(f.interestKeys).toEqual([])
    expect(f.desiredPartnerInterests).toEqual([])
  })

  it('tek yönlü sınır kaydedilebilir (yalnız alt sınır)', async () => {
    maybeSingle.mockResolvedValue({
      data: {
        age_min: 20,
        age_max: null,
        same_city_only: false,
        interest_keys: [],
        desired_partner_interests: [],
      },
    })
    const f = await getMatchFilters()
    expect(f.ageMin).toBe(20)
    expect(f.ageMax).toBeNull()
  })

  it('EMPTY_MATCH_FILTERS paylaşılan nesne olarak MUTASYONA uğramamalı', async () => {
    // Aynı sabit her çağrıda dönüyor; biri onu değiştirirse sonraki
    // kullanıcılar bozuk filtre görür.
    maybeSingle.mockResolvedValue({ data: null })
    const ilk = await getMatchFilters()
    ilk.interestKeys.push('kirletildi')

    const ikinci = await getMatchFilters()
    expect(ikinci.interestKeys).toEqual([])
  })
})
