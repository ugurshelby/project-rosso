import 'server-only'

import { createClient } from '@/lib/supabase/server'

// ---------------------------------------------------------------------------
// FAZ 1 UI — Sert filtreler okuma katmanı (server-only).
//   docs/plans/active/sosyal-filtreleme-ve-oneri-plani.md §3, migration 0081.
//   Satır yoksa tüm alanlar boş/null döner (filtre kapalı) — build_match_batch
//   ve get_suggestions'ın "satır yoksa no-op" davranışıyla birebir eşleşir.
// ---------------------------------------------------------------------------

export interface MatchFilters {
  ageMin: number | null
  ageMax: number | null
  sameCityOnly: boolean
  interestKeys: string[]
  desiredPartnerInterests: string[]
}

export const EMPTY_MATCH_FILTERS: MatchFilters = {
  ageMin: null,
  ageMax: null,
  sameCityOnly: false,
  interestKeys: [],
  desiredPartnerInterests: [],
}

export async function getMatchFilters(): Promise<MatchFilters> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('user_match_filters')
    .select('age_min, age_max, same_city_only, interest_keys, desired_partner_interests')
    .maybeSingle()

  if (!data) return EMPTY_MATCH_FILTERS

  return {
    ageMin: data.age_min,
    ageMax: data.age_max,
    sameCityOnly: data.same_city_only,
    interestKeys: data.interest_keys ?? [],
    desiredPartnerInterests: data.desired_partner_interests ?? [],
  }
}
