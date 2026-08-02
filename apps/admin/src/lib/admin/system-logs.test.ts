// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { getSystemLogsSummary } from './system-logs'
import type { SupabaseClient } from '@supabase/supabase-js'

interface Row {
  created_at: string
  user_id: string | null
  operation: string | null
  error_code: string | null
  error_message: string | null
  severity: string | null
}

/** Zincirlenebilir sorgu mock'u (stats.test.ts deseni). */
function makeClient(rows: Row[], error: unknown = null) {
  const q: Record<string, unknown> = {
    then: (resolve: (v: unknown) => void) => resolve({ data: rows, error }),
    select: () => q,
    gte: () => q,
    in: () => q,
    order: () => q,
    limit: () => q,
  }
  return { from: () => q } as unknown as SupabaseClient
}

function row(over: Partial<Row> = {}): Row {
  return {
    created_at: '2026-08-01T10:00:00Z',
    user_id: 'u1',
    operation: 'spotify_recently_played',
    error_code: 'spotify_403_forbidden',
    error_message: 'The user is not registered',
    severity: 'error',
    ...over,
  }
}

describe('getSystemLogsSummary', () => {
  it('ayni sorunu TEK satirda gruplar, tekrari sayar', async () => {
    // Canlı olay: Yankı'nın 403'ü 126 kez tekrarlamıştı. 126 satır göstermek
    // tek sorunu 126 kez göstermektir — asıl soru "kaç FARKLI sorun var".
    const rows = Array.from({ length: 126 }, (_, i) =>
      row({ created_at: `2026-08-01T10:${String(i % 60).padStart(2, '0')}:00Z` }),
    )
    const s = await getSystemLogsSummary(makeClient(rows))

    expect(s.groups).toHaveLength(1)
    expect(s.groups[0]!.count).toBe(126)
    expect(s.groups[0]!.operation).toBe('spotify_recently_played')
  })

  it('etkilenen KULLANICI sayisini ayirir (tekil hesap sorunu mu, yaygin mi)', async () => {
    const s = await getSystemLogsSummary(
      makeClient([row({ user_id: 'a' }), row({ user_id: 'a' }), row({ user_id: 'b' })]),
    )
    expect(s.groups[0]!.count).toBe(3)
    expect(s.groups[0]!.affectedUsers).toBe(2)
  })

  it('error, warn ustunde siralanir', async () => {
    const s = await getSystemLogsSummary(
      makeClient([
        row({ severity: 'warn', operation: 'journey_covers', error_code: 'covers_failed' }),
        row({ severity: 'error', operation: 'spotify_recently_played' }),
      ]),
    )
    expect(s.groups[0]!.severity).toBe('error')
    expect(s.groups[1]!.severity).toBe('warn')
  })

  it('ayni ciddiyette TAZE olan once gelir (cok tekrarlayan degil)', async () => {
    // Dün bitmiş 50'lik bir sorun, bugün başlayan yeni hatanın üstünde durmamalı.
    const eski = Array.from({ length: 50 }, () =>
      row({ operation: 'eski_is', error_code: 'x', created_at: '2026-07-25T10:00:00Z' }),
    )
    const yeni = [row({ operation: 'yeni_is', error_code: 'y', created_at: '2026-08-01T23:00:00Z' })]
    const s = await getSystemLogsSummary(makeClient([...eski, ...yeni]))

    expect(s.groups[0]!.operation).toBe('yeni_is')
  })

  it('severity yazim farklarini normalize eder', async () => {
    const s = await getSystemLogsSummary(
      makeClient([row({ severity: 'ERROR' }), row({ severity: 'Warning', operation: 'x' })]),
    )
    expect(s.groups.map((g) => g.severity).sort()).toEqual(['error', 'warn'])
  })

  it('ornek mesaj EN SON goruleni tutar (teshis guncel kalsin)', async () => {
    const s = await getSystemLogsSummary(
      makeClient([
        row({ created_at: '2026-08-01T09:00:00Z', error_message: 'eski' }),
        row({ created_at: '2026-08-01T11:00:00Z', error_message: 'yeni' }),
      ]),
    )
    expect(s.groups[0]!.sampleMessage).toBe('yeni')
  })

  it('sorgu patlarsa failed=true doner — "hata yok" DEMEZ', async () => {
    // Sessiz boşluk yanlış güven verir: panel kör olduğunu söylemeli.
    const s = await getSystemLogsSummary(makeClient([], { message: 'boom' }))
    expect(s.failed).toBe(true)
    expect(s.groups).toEqual([])
  })

  it('bos pencerede failed=false, grup yok', async () => {
    const s = await getSystemLogsSummary(makeClient([]))
    expect(s.failed).toBe(false)
    expect(s.groups).toEqual([])
    expect(s.errorCount).toBe(0)
  })
})
