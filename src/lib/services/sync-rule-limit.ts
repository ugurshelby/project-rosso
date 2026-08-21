/*
 * ⚠ ÖLÜ KOD (ölçüldü 2026-08-22, refine turu 4) — hiçbir yerden import
 * edilmiyor. Senkron kuralı limiti artık rota içinde kontrol ediliyor.
 *
 * SİLİNMEDİ: dosya silme ayrı onay ister (project rules §6). Efendim
 * onaylarsa bu dosya kaldırılabilir.
 */
import 'server-only'
import { createClient } from '@/lib/supabase/server'

/** Kullanıcı başına maksimum aktif sync kuralı sayısı (snowball önleme). */
export const MAX_ACTIVE_SYNC_RULES = 10

/**
 * Kullanıcının aktif sync kuralı sayısını kontrol eder.
 * Sınır aşılmışsa `{ allowed: false }` döner; kullanıcı uyarılmalı.
 * sync_rules tablosu Faz 6'da oluşturulacak; o zamana kadar her zaman allowed.
 */
export async function checkSyncRuleLimit(
  userId: string,
): Promise<{ allowed: boolean; current: number; max: number }> {
  try {
    const supabase = await createClient()
    // sync_rules tablosu Faz 6'da oluşturulacak; tablo yoksa error branch izin verir
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { count, error } = await (supabase as any)
      .from('sync_rules')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('enabled', true)

    if (error) {
      // Tablo henüz yok (Faz 6'da oluşturulacak) — izin ver
      return { allowed: true, current: 0, max: MAX_ACTIVE_SYNC_RULES }
    }

    const current = count ?? 0
    return { allowed: current < MAX_ACTIVE_SYNC_RULES, current, max: MAX_ACTIVE_SYNC_RULES }
  } catch {
    // Graceful degradation
    return { allowed: true, current: 0, max: MAX_ACTIVE_SYNC_RULES }
  }
}
