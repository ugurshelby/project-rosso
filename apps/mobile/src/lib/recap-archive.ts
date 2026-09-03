import type { RecapRow } from './queries'

/** Web `archive-by-year.tsx` ile aynı bölümleme mantığı. */

export interface RecapYearSection {
  year: string
  yearly: RecapRow | null
  months: RecapRow[]
}

/** 'Mayıs 2026' → '2026' · '2025' → '2025' */
export function recapYearOf(label: string): string {
  const parts = label.trim().split(/\s+/)
  return parts[parts.length - 1]!
}

const MONTH_DISPLAY: Record<string, string> = {
  ocak: 'January',
  şubat: 'February',
  subat: 'February',
  mart: 'March',
  nisan: 'April',
  mayıs: 'May',
  mayis: 'May',
  haziran: 'June',
  temmuz: 'July',
  ağustos: 'August',
  agustos: 'August',
  eylül: 'September',
  eylul: 'September',
  ekim: 'October',
  kasım: 'November',
  kasim: 'November',
  aralık: 'December',
  aralik: 'December',
  january: 'January',
  february: 'February',
  march: 'March',
  april: 'April',
  may: 'May',
  june: 'June',
  july: 'July',
  august: 'August',
  september: 'September',
  october: 'October',
  november: 'November',
  december: 'December',
}

/** 'Mayıs 2026' → 'May' · 'July 2026' → 'July' */
export function recapMonthOf(label: string): string {
  const parts = label.trim().split(/\s+/)
  const raw = parts.length > 1 ? parts.slice(0, -1).join(' ') : label
  const mapped = MONTH_DISPLAY[raw.toLocaleLowerCase('tr')]
  return mapped ?? raw
}

export function buildRecapYearSections(
  monthly: RecapRow[],
  yearly: RecapRow[],
): RecapYearSection[] {
  const byYear = new Map<string, RecapYearSection>()

  for (const y of yearly) {
    const year = recapYearOf(y.period_label)
    byYear.set(year, { year, yearly: y, months: [] })
  }
  for (const m of monthly) {
    const year = recapYearOf(m.period_label)
    const section = byYear.get(year) ?? { year, yearly: null, months: [] }
    section.months.push(m)
    byYear.set(year, section)
  }

  const sections = [...byYear.values()]
  sections.sort((a, b) => Number(b.year) - Number(a.year))
  for (const s of sections) {
    s.months.sort((a, b) => b.period_start.localeCompare(a.period_start))
  }
  return sections
}

export function pickLatestRecap(rows: RecapRow[]): RecapRow | null {
  if (rows.length === 0) return null
  return rows.reduce((best, row) =>
    row.period_start > best.period_start ? row : best,
  )
}
