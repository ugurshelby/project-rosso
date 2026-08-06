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

/** 'Mayıs 2026' → 'Mayıs' */
export function recapMonthOf(label: string): string {
  const parts = label.trim().split(/\s+/)
  return parts.length > 1 ? parts.slice(0, -1).join(' ') : label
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
