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

/**
 * "Filtre yok" hâlinin referans değeri — karşılaştırma ve varsayılan için.
 *
 * ⚠ `readonly`: bu sabit PAYLAŞILAN bir nesne. Eskiden `getMatchFilters()`
 * filtre kaydı olmayan her kullanıcıya bunun KENDİSİNİ döndürüyordu; çağıran
 * taraf `interestKeys.push(...)` yapsa sabit kalıcı olarak kirleniyor ve
 * sonraki tüm kullanıcılar yanlış filtre görüyordu (test yakaladı, Plan 10
 * FAZ 7). Artık her çağrı kendi kopyasını alır — aşağıdaki `bosFiltreler()`.
 */
export const EMPTY_MATCH_FILTERS: Readonly<MatchFilters> = Object.freeze({
  ageMin: null,
  ageMax: null,
  sameCityOnly: false,
  interestKeys: Object.freeze([]) as unknown as string[],
  desiredPartnerInterests: Object.freeze([]) as unknown as string[],
})

/** Her çağrıda TAZE "filtre yok" nesnesi — paylaşılan sabit sızmasın. */
function bosFiltreler(): MatchFilters {
  return {
    ageMin: null,
    ageMax: null,
    sameCityOnly: false,
    interestKeys: [],
    desiredPartnerInterests: [],
  }
}

export async function getMatchFilters(): Promise<MatchFilters> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('user_match_filters')
    .select('age_min, age_max, same_city_only, interest_keys, desired_partner_interests')
    .maybeSingle()

  if (!data) return bosFiltreler()

  return {
    ageMin: data.age_min,
    ageMax: data.age_max,
    sameCityOnly: data.same_city_only,
    interestKeys: data.interest_keys ?? [],
    desiredPartnerInterests: data.desired_partner_interests ?? [],
  }
}
