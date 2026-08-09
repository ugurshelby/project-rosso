/**
 * Dönem → tarih aralığı — SAF mantık, RN'e bağımlı DEĞİL (§14 test kuralı).
 *
 * 🔴 FAZ 11.1d. Web karşılığı `src/lib/analytics/engine.ts:29` → `getDateRange`.
 *    Değerler **birebir** aynı olmalı: aynı kullanıcı web'de "Haftalık"a,
 *    mobilde "Haftalık"a bastığında farklı sayı görürse ikisinden biri
 *    yalan söylüyor demektir (§0 "web nasışsa app de öyle").
 *
 * ## Neden `rosso_bugun()` (İstanbul günü) DEĞİL
 *
 * Hafızadaki ders *"Rosso'da bugün = İstanbul günü"* **takvim günü** sınırı
 * çizen sorgular içindir (`CURRENT_DATE` gece 00:00–03:00 arası dünü gösterir).
 * Buradaki pencere takvim değil **kayan** bir penceredir: "son 7 gün", "son 1
 * ay". Web de öyle hesaplıyor (`setUTCDate(-7)`), sınırı bir güne oturtmuyor.
 *
 * Mobilde ayrı bir ölçü kullanmak — örneğin İstanbul gün başına yuvarlamak —
 * web'le mobili sistematik olarak ayrıştırırdı. **Üretim ve okuma aynı ölçüde
 * olmalı** kuralının uygulaması budur: burada aynı ölçü, web'in ölçüsüdür.
 */

import type { Period } from './period'

export interface DateRange {
  /** `null` = sınır yok (tüm zamanlar). */
  from: Date | null
  to: Date
}

/**
 * @param now Testler saate bağımlı olmasın diye parametre (aynı desen
 *   `periodSubLabel`'da da var).
 */
export function getDateRange(period: Period, now: Date = new Date()): DateRange {
  const to = new Date(now)
  if (period === 'alltime') return { from: null, to }

  const from = new Date(to)
  if (period === 'week') {
    from.setUTCDate(from.getUTCDate() - 7)
  } else if (period === 'month') {
    from.setUTCMonth(from.getUTCMonth() - 1)
  } else {
    from.setUTCFullYear(from.getUTCFullYear() - 1)
  }
  return { from, to }
}
