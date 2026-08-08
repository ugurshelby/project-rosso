// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { getImportCoverage, coverageVerdict, type CoverageRow } from './import-coverage'
import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * A10 — import kapsama denetimi testleri.
 *
 * En kritik davranış `failed` bayrağı: RPC patlarsa panel "sorun yok"
 * göstermemeli. Boş sonuç ile başarısız sorgu aynı şey değildir — bu ders
 * system-logs.ts'te de aynen geçerli.
 */

interface RawRow {
  user_id: string
  weeks_checked: number
  weeks_ok: number
  weeks_partial: number
  weeks_missing: number
  worst_pct: number | string | null
}

function makeClient(rows: RawRow[], error: unknown = null) {
  return {
    rpc: async () => ({ data: rows, error }),
  } as unknown as SupabaseClient
}

function raw(over: Partial<RawRow> = {}): RawRow {
  return {
    user_id: 'u1',
    weeks_checked: 5,
    weeks_ok: 5,
    weeks_partial: 0,
    weeks_missing: 0,
    worst_pct: 99.5,
    ...over,
  }
}

describe('getImportCoverage', () => {
  it('canlı ölçümdeki gerçek satırı doğru okur', async () => {
    // 2026-08-02 canlı: 5 hafta, 4 ok, 1 partial, en kötü %37,1
    const client = makeClient([
      raw({ weeks_ok: 4, weeks_partial: 1, worst_pct: '37.1' }),
    ])

    const summary = await getImportCoverage(client)
    expect(summary.failed).toBe(false)
    expect(summary.rows[0]).toEqual({
      userId: 'u1',
      weeksChecked: 5,
      weeksOk: 4,
      weeksPartial: 1,
      weeksMissing: 0,
      worstPct: 37.1,
    })
    expect(summary.usersWithGaps).toBe(1)
  })

  it('worst_pct string gelirse sayıya çevrilir (numeric → string riski)', async () => {
    const client = makeClient([raw({ worst_pct: '88.4' })])
    const summary = await getImportCoverage(client)
    expect(summary.rows[0].worstPct).toBe(88.4)
    expect(typeof summary.rows[0].worstPct).toBe('number')
  })

  it('RPC patlarsa failed=true — panel "sorun yok" SANMAMALI', async () => {
    const client = makeClient([], { message: 'boom' })
    const summary = await getImportCoverage(client)
    expect(summary.failed).toBe(true)
    expect(summary.rows).toEqual([])
    // Kritik: sıfır satır "temiz" olarak okunmamalı.
    expect(summary.usersWithGaps).toBe(0)
  })

  it('temiz kullanıcı boşluk sayısına girmez', async () => {
    const client = makeClient([raw()])
    const summary = await getImportCoverage(client)
    expect(summary.usersWithGaps).toBe(0)
  })

  it('sorunlu kullanıcı listede ÖNCE gelir', async () => {
    const client = makeClient([
      raw({ user_id: 'temiz', weeks_ok: 5, worst_pct: 99.9 }),
      raw({ user_id: 'sorunlu', weeks_ok: 3, weeks_missing: 2, worst_pct: 0 }),
      raw({ user_id: 'kismi', weeks_ok: 4, weeks_partial: 1, worst_pct: 37.1 }),
    ])

    const summary = await getImportCoverage(client)
    expect(summary.rows.map((r) => r.userId)).toEqual(['sorunlu', 'kismi', 'temiz'])
    expect(summary.usersWithGaps).toBe(2)
  })
})

describe('coverageVerdict', () => {
  function row(over: Partial<CoverageRow> = {}): CoverageRow {
    return {
      userId: 'u1',
      weeksChecked: 5,
      weeksOk: 5,
      weeksPartial: 0,
      weeksMissing: 0,
      worstPct: 99.5,
      ...over,
    }
  }

  it('hepsi ok ise temiz', () => {
    expect(coverageVerdict(row())).toBe('temiz')
  })

  it('kısmi hafta varsa incele — "bozuk" DEĞİL (ZIP kesme noktası olabilir)', () => {
    expect(coverageVerdict(row({ weeksOk: 4, weeksPartial: 1 }))).toBe('incele')
  })

  it('hiç veri olmayan hafta varsa eksik', () => {
    expect(coverageVerdict(row({ weeksOk: 3, weeksMissing: 2 }))).toBe('eksik')
  })

  it('eksik, kısmiden baskındır', () => {
    expect(coverageVerdict(row({ weeksPartial: 1, weeksMissing: 1 }))).toBe('eksik')
  })
})
