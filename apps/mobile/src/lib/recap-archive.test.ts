import { describe, expect, it } from 'vitest'
import {
  buildRecapYearSections,
  pickLatestRecap,
  recapMonthOf,
  recapYearOf,
} from './recap-archive'
import type { RecapRow } from './queries'

function row(
  label: string,
  start: string,
  type: 'month' | 'year' = 'month',
): RecapRow {
  return {
    id: `${label}-${start}`,
    period_type: type,
    period_label: label,
    period_start: start,
    period_end: start,
  }
}

describe('recapYearOf', () => {
  it('aylık etiketten yıl çıkarır', () => {
    expect(recapYearOf('Mayıs 2026')).toBe('2026')
  })

  it('yıllık etiketi korur', () => {
    expect(recapYearOf('2025')).toBe('2025')
  })
})

describe('recapMonthOf', () => {
  it('ay adını döner', () => {
    expect(recapMonthOf('Mayıs 2026')).toBe('Mayıs')
  })
})

describe('pickLatestRecap', () => {
  it('en yeni period_start seçer', () => {
    const latest = pickLatestRecap([
      row('Nisan 2026', '2026-04-01'),
      row('Mayıs 2026', '2026-05-01'),
    ])
    expect(latest?.period_label).toBe('Mayıs 2026')
  })
})

describe('buildRecapYearSections', () => {
  it('yılları yeni → eski sıralar ve ayları gruplar', () => {
    const sections = buildRecapYearSections(
      [
        row('Mayıs 2026', '2026-05-01'),
        row('Nisan 2026', '2026-04-01'),
      ],
      [row('2025', '2025-01-01', 'year')],
    )

    expect(sections.map((s) => s.year)).toEqual(['2026', '2025'])
    expect(sections[0]?.months.map((m) => m.period_label)).toEqual(['Mayıs 2026', 'Nisan 2026'])
    expect(sections[1]?.yearly?.period_label).toBe('2025')
  })
})
