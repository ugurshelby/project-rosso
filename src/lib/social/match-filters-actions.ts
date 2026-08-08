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
//
// ⚠ KIRIK 2 (Efendim'in testi, 2026-08-06): filtre kaydediliyordu ama günün
//   slotları YENİDEN ÜRETİLMİYORDU. Ölçüm: slotlar 11:22'de üretilmiş, filtre
//   12:27'de değişmiş → 25-30 yaş seçilmesine rağmen 20 ve 22 yaşındakiler
//   listede kalmıştı. Filtre `build_match_batch` içinde DOĞRU çalışıyordu;
//   sorun o fonksiyonun hiç çağrılmamasıydı.
//   Çözüm: kaydetme/sıfırlama sonrası `refreshMatchSlots()`.
// ---------------------------------------------------------------------------

/**
 * Filtre değişikliğinden sonra günün eşleşme slotlarını yeniden üretir.
 *
 * ⚠ `build_match_batch` idempotenttir (0237): yalnız dokunulmamış `active`
 * slotları siler; `requested` / `matched` / `rejected` KORUNUR. Yani istek
 * gönderdiğiniz kişi filtre daralsa bile listeden düşmez — aksi hâlde
 * "istek gönderdim, kişi kayboldu" durumu doğardı.
 *
 * Hata yutulur: filtre kaydı başarılıysa kullanıcıya hata göstermek yanlış
 * olur (kayıt gerçekten oldu). Slotlar en geç ertesi turda düzelir.
 */
async function refreshMatchSlots(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
): Promise<void> {
  try {
    await supabase.rpc('build_match_batch', { p_user_id: userId })
  } catch {
    // sessiz — filtre kaydı zaten başarılı
  }
}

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

  // Yeni filtreyi günün slotlarına UYGULA (KIRIK 2).
  await refreshMatchSlots(supabase, user.id)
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

  // Filtre kalktı → havuz genişledi, slotları yeniden üret (KIRIK 2).
  await refreshMatchSlots(supabase, user.id)
  return { ok: true, data: undefined }
}
