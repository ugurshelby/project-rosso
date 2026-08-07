/**
 * Dönem etiketleri — SAF mantık, RN'e bağımlı DEĞİL (§14 test kuralı).
 *
 * Web karşılığı: `src/components/recap/period-selector.tsx` içindeki
 * `PERIOD_LABELS` + `getPeriodSubLabel`. Aynı metinler, aynı biçim —
 * §0 "web nasılsa app de öyle".
 */

export type Period = 'week' | 'month' | 'year' | 'alltime'

export const ALL_PERIODS: Period[] = ['week', 'month', 'year', 'alltime']

export const PERIOD_LABELS: Record<Period, string> = {
  week: 'Haftalık',
  month: 'Aylık',
  year: 'Yıllık',
  alltime: 'Tüm Zamanlar',
}

/**
 * Dönemin altında görünen bağlam metni ("Ağustos 2026", "1 – 8 Ağu"…).
 *
 * `now` PARAMETRE — testler saate bağımlı olmasın diye. (Aynı desen
 * `relative-time.ts`'te de var; oradaki ders: sabit saat verilmezse test
 * gece yarısı kırılır.)
 */
export function periodSubLabel(period: Period, now: Date = new Date()): string | null {
  if (period === 'month') {
    return now.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })
  }
  if (period === 'year') {
    return String(now.getFullYear())
  }
  if (period === 'week') {
    const from = new Date(now)
    from.setDate(from.getDate() - 7)
    const f = from.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })
    const t = now.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })
    return `${f} – ${t}`
  }
  // alltime → bağlam metni yok; "Tüm Zamanlar" zaten kendini anlatıyor.
  return null
}

/**
 * Bir dönem faz kilidi altında mı?
 *
 * ⚠ Kilitli dönem **gizlenmez** — mühürlü gösterilir (mobil-design.md §7).
 * Bu yüzden `allowed` listesi "hangileri açık" der, "hangileri görünür" demez.
 */
export function isPeriodLocked(period: Period, allowed: Period[]): boolean {
  return !allowed.includes(period)
}
