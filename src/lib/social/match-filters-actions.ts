'use server'

import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import type { ActionResult } from '@/lib/social/onboarding'
import type { MatchFilters } from '@/lib/social/match-filters'

// ---------------------------------------------------------------------------
// FAZ 1 UI — Filtre kaydetme (server action).
//   docs/plans/active/sosyal-filtreleme-ve-oneri-plani.md §3.
//   RLS auth.uid()=user_id ile korunur (migration 0081); burada ayrıca
//   sunucu tarafı basit doğrulama (yaş aralığı, ters-ilgi ≤5).
// ---------------------------------------------------------------------------

export async function saveMatchFilters(filters: MatchFilters): Promise<ActionResult> {
  const user = await requireAuth()

  if (
    filters.ageMin != null &&
    filters.ageMax != null &&
    filters.ageMin > filters.ageMax
  ) {
    return { ok: false, error: 'Minimum yaş, maksimumdan büyük olamaz.' }
  }
  if (filters.desiredPartnerInterests.length > 5) {
    return { ok: false, error: 'Karşı taraftan en fazla 5 ilgi alanı seçebilirsin.' }
  }

  const supabase = await createClient()
  const { error } = await supabase.from('user_match_filters').upsert({
    user_id: user.id,
    age_min: filters.ageMin,
    age_max: filters.ageMax,
    same_city_only: filters.sameCityOnly,
    interest_keys: filters.interestKeys,
    desired_partner_interests: filters.desiredPartnerInterests,
    updated_at: new Date().toISOString(),
  })

  if (error) {
    return { ok: false, error: 'Filtreler kaydedilemedi, tekrar dene.' }
  }
  return { ok: true, data: undefined }
}

/** Tüm filtreleri sıfırlar (satırı boş değerlerle üzerine yazar — silmez). */
export async function clearMatchFilters(): Promise<ActionResult> {
  const user = await requireAuth()

  const supabase = await createClient()
  const { error } = await supabase.from('user_match_filters').upsert({
    user_id: user.id,
    age_min: null,
    age_max: null,
    same_city_only: false,
    interest_keys: [],
    desired_partner_interests: [],
    updated_at: new Date().toISOString(),
  })

  if (error) {
    return { ok: false, error: 'Filtreler sıfırlanamadı, tekrar dene.' }
  }
  return { ok: true, data: undefined }
}
