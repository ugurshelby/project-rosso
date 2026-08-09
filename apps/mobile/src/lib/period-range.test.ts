import { describe, expect, it } from 'vitest'
import { getDateRange } from './period-range'

/**
 * FAZ 11.1d — dönem penceresi web'le BİREBİR aynı olmalı.
 *
 * Bu test bir davranışı dondurur: mobil pencere kayarsa aynı kullanıcı web'de
 * ve mobilde "Haftalık"a bastığında farklı sayı görür ve ikisinden biri yalan
 * söylemiş olur (§0). Referans: `src/lib/analytics/engine.ts:29`.
 */
const NOW = new Date('2026-08-09T12:00:00Z')

describe('getDateRange', () => {
  it('alltime: alt sınır yok', () => {
    const r = getDateRange('alltime', NOW)
    expect(r.from).toBeNull()
    expect(r.to.toISOString()).toBe(NOW.toISOString())
  })

  it('week: tam 7 gün geri (web ile aynı)', () => {
    const r = getDateRange('week', NOW)
    expect(r.from?.toISOString()).toBe('2026-08-02T12:00:00.000Z')
  })

  it('month: 1 ay geri', () => {
    const r = getDateRange('month', NOW)
    expect(r.from?.toISOString()).toBe('2026-07-09T12:00:00.000Z')
  })

  it('year: 1 yıl geri', () => {
    const r = getDateRange('year', NOW)
    expect(r.from?.toISOString()).toBe('2025-08-09T12:00:00.000Z')
  })

  it('dört dönem birbirinden FARKLI pencere üretir', () => {
    // K3'ün özü: dört sekme aynı veriyi gösteriyordu. Pencereler ayrışmazsa
    // sorgu ayrışsa bile sonuç aynı kalır.
    const pencereler = (['week', 'month', 'year', 'alltime'] as const).map(
      (p) => getDateRange(p, NOW).from?.toISOString() ?? 'null',
    )
    expect(new Set(pencereler).size).toBe(4)
  })

  it('verilen `now` değiştirilmez (yan etki yok)', () => {
    const kopya = new Date(NOW)
    getDateRange('week', NOW)
    expect(NOW.toISOString()).toBe(kopya.toISOString())
  })
})
