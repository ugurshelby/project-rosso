import 'server-only'
import { createClient } from '@/lib/supabase/server'
import { APP_LOCALE } from '@/lib/locale'

/**
 * A6 — "Bu yıl/ay arabada X saat".
 * Plan: docs/plans/02-zip-verisi-urune-baglama.md → P3
 *
 * ⚠ **Ayrı ekran YOK.** Plan bunu açıkça söylüyor: araba verisi recap ve
 * journey içinde TEK CÜMLE olarak geçer. Kendi kartı, kendi sayfası olmaz —
 * 114 seans bir ürün yüzeyini taşıyacak kadar zengin değil, ama bir anlatı
 * cümlesini zenginleştirir.
 *
 * ⚠ "Veri yoksa özellik yok": seans sıfırsa `null` döner ve çağıran hiçbir
 * şey render etmez. Boş kart / "0 saat" yazısı YASAK.
 */

export interface CarListeningSummary {
  sessionCount: number
  totalHours: number
  firstSession: string | null
  lastSession: string | null
}

export async function getCarListeningSummary(
  userId: string,
  { from, to }: { from?: Date | string; to?: Date | string } = {},
): Promise<CarListeningSummary | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('car_listening_summary', {
    p_user_id: userId,
    // Üretilen tip `string | undefined` bekliyor (SQL DEFAULT NULL karşılığı) —
    // atlanan parametre = NULL, açıkça null geçmek tip hatası verir.
    p_from: from ? new Date(from).toISOString() : undefined,
    p_to: to ? new Date(to).toISOString() : undefined,
  })

  if (error || !data) return null

  const row = (data as Array<{
    session_count: number | null
    total_hours: number | null
    first_session: string | null
    last_session: string | null
  }>)[0]

  // Seans yoksa özellik de yok — çağıran `null` görünce hiç render etmez.
  if (!row || !row.session_count) return null

  return {
    sessionCount: row.session_count,
    totalHours: Number(row.total_hours ?? 0),
    firstSession: row.first_session,
    lastSession: row.last_session,
  }
}

/**
 * Anlatı cümlesi. Recap/Journey bunu olduğu gibi basar.
 *
 * Ton: `yaratici-vizyon-ui-copy.md` — sayıyı bağırmadan, hatırlatarak söyler.
 * "18.4 saat" değil "18 saat" — ondalık bir yolculuğu anlatmaz.
 */
export function carSentence(
  summary: CarListeningSummary,
  period: 'year' | 'month' | 'all' = 'all',
): string {
  const hours = Math.round(summary.totalHours)
  if (hours < 1) return `You put music on in the car ${summary.sessionCount} times.`

  const when = period === 'year' ? 'This year' : period === 'month' ? 'This month' : 'So far'
  return `${when} you listened to ${hours.toLocaleString(APP_LOCALE)} hours of music in the car.`
}
