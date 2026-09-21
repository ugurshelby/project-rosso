'use server'

import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import type { ActionResult } from '@/lib/social/onboarding'
import { matchFiltersInputSchema, type MatchFiltersInput } from '@/lib/social/match-filters-shared'

// ---------------------------------------------------------------------------
// Eşleşme filtrelerini kaydeder (set_match_filters RPC). Doğrulama hem burada
// (zod) hem DB'de yapılır; başarıda RPC bugünün eşleşme + öneri paketini yeni
// filtreyle yeniden kurar — çağıran taraf sayfayı tazelemekle yetinir.
// ---------------------------------------------------------------------------

const DB_HATALARI: Record<string, string> = {
  city_missing: 'Add a city to your profile to match within your city.',
  age_range_invalid: 'The minimum age can’t be above the maximum.',
}

export async function saveMatchFilters(input: MatchFiltersInput): Promise<ActionResult> {
  await requireAuth()

  const parsed = matchFiltersInputSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid filters.' }
  }
  const v = parsed.data

  const supabase = await createClient()
  const { error } = await supabase.rpc('set_match_filters', {
    // NULL = "sınır yok" (SQL kabul eder); üretilen tip varsayılansız parametreyi null'suz gösterir.
    p_age_min: v.ageMin as number,
    p_age_max: v.ageMax as number,
    p_same_city: v.sameCityOnly,
    p_gender_pref: v.genderPref,
  })

  if (error) {
    const bilinen = Object.entries(DB_HATALARI).find(([kod]) => error.message.includes(kod))
    return { ok: false, error: bilinen ? bilinen[1] : 'Couldn’t save your filters, try again.' }
  }
  return { ok: true, data: undefined }
}
