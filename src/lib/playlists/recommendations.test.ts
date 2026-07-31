import { describe, it, expect, vi, beforeEach } from 'vitest'

// ---------------------------------------------------------------------------
// recommendations.ts — paket #7 (`playlist_reco_pkg`, 0173) okuma katmanı.
//
// ⚠ Bu dosyanın 2026-08-01'e kadar HİÇ testi yoktu.
//
// EN KRİTİK AYRIM: `personal` mod pakete geçti, `catalog` (Faz 2) RPC'de KALDI.
// Ayrıca "paket yok" (null) ile "öneri yok" (boş dizi) FARKLI durumlar:
// ilki "hazırlanıyor" gösterir, ikincisi bölümü gizler. Karışırsa kullanıcıya
// "bu listeye önerimiz yok" denir — oysa paket henüz üretilmemiştir.
// ---------------------------------------------------------------------------

type MockRow = Record<string, unknown>

let mockSingleData: MockRow | null = null
let mockSingleError: { message: string } | null = null
let mockRpcData: MockRow[] | null = null
let mockRpcError: { message: string } | null = null

let recordedRpcCalls: Array<{ fn: string; args: Record<string, unknown> }> = []
let recordedFromTables: string[] = []
let recordedEqs: Array<[string, unknown]> = []

const fromMock = vi.fn((table: string) => {
  recordedFromTables.push(table)
  const builder = {
    select: (..._a: unknown[]) => builder,
    eq: (col: string, val: unknown) => {
      recordedEqs.push([col, val])
      return builder
    },
    maybeSingle: () =>
      Promise.resolve({ data: mockSingleData, error: mockSingleError }),
  }
  return builder
})

const rpcMock = vi.fn((fn: string, args: Record<string, unknown>) => {
  recordedRpcCalls.push({ fn, args })
  return Promise.resolve({ data: mockRpcData, error: mockRpcError })
})

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({ from: fromMock, rpc: rpcMock })),
}))

vi.mock('@/lib/system-log', () => ({ systemLog: vi.fn(async () => {}) }))

vi.mock('@/lib/phase/read', () => ({
  getPhaseState: vi.fn(async () => ({ capabilities: { canSeeHistory: true } })),
}))

import {
  getPlaylistRecommendationPackage,
  getPlaylistRecommendations,
  touchPlaylistViewed,
} from './recommendations'

beforeEach(() => {
  mockSingleData = null
  mockSingleError = null
  mockRpcData = null
  mockRpcError = null
  recordedRpcCalls = []
  recordedFromTables = []
  recordedEqs = []
})

const payload = [
  {
    track_id: 't1',
    title: 'Tüh tüh',
    artists: ['Sanatçı A'],
    album: 'Albüm',
    spotify_id: 'sp1',
    genres: ['rap'],
    play_count: 47,
    reason: 'loved',
  },
  {
    track_id: 't2',
    title: 'İkinci',
    artists: null,
    album: null,
    spotify_id: null,
    genres: null,
    play_count: 3,
    reason: 'artist_discovery',
  },
  {
    track_id: 't3',
    title: 'Üçüncü',
    artists: ['B'],
    album: null,
    spotify_id: null,
    genres: [],
    play_count: 0,
    reason: 'catalog',
  },
]

describe('getPlaylistRecommendationPackage', () => {
  it('paketi okur, user+playlist ile sorar, RPC çağırmaz', async () => {
    mockSingleData = { payload }

    const result = await getPlaylistRecommendationPackage('u1', 'p1', 5)

    expect(recordedFromTables).toEqual(['playlist_reco_pkg'])
    expect(recordedEqs).toEqual([
      ['user_id', 'u1'],
      ['playlist_id', 'p1'],
    ])
    expect(recordedRpcCalls).toHaveLength(0) // canlı hesaba DÜŞMEDİ
    expect(result).toHaveLength(3)
    expect(result?.[0].title).toBe('Tüh tüh')
    expect(result?.[0].playCount).toBe(47)
  })

  it('limit kadar keser (paket 20 tutar, sayfa 5 gösterir)', async () => {
    mockSingleData = { payload }

    const result = await getPlaylistRecommendationPackage('u1', 'p1', 2)

    expect(result).toHaveLength(2)
  })

  it('üç reason değerini de doğru eşler', async () => {
    mockSingleData = { payload }

    const result = await getPlaylistRecommendationPackage('u1', 'p1', 5)

    expect(result?.[0].reason).toBe('loved')
    expect(result?.[1].reason).toBe('artist_discovery')
    expect(result?.[2].reason).toBe('catalog')
  })

  it('bilinmeyen reason "loved"a düşer (RPC yoluyla aynı)', async () => {
    mockSingleData = {
      payload: [{ ...payload[0], reason: 'bilinmeyen_deger' }],
    }

    const result = await getPlaylistRecommendationPackage('u1', 'p1', 5)

    expect(result?.[0].reason).toBe('loved')
  })

  it('null diziler boş diziye düşer', async () => {
    mockSingleData = { payload }

    const result = await getPlaylistRecommendationPackage('u1', 'p1', 5)

    expect(result?.[1].artists).toEqual([])
    expect(result?.[1].genres).toEqual([])
  })

  it('⚠ paket YOKSA null döner — canlı hesaba DÜŞMEZ', async () => {
    mockSingleData = null

    const result = await getPlaylistRecommendationPackage('u1', 'p1', 5)

    expect(result).toBeNull()
    // null = "hazırlanıyor". RPC yedeğine düşerse 6 sn EN KÖTÜ ANDA geri gelir.
    expect(recordedRpcCalls).toHaveLength(0)
  })

  it('okuma hatasında da null döner, RPC yedeğine düşmez', async () => {
    mockSingleError = { message: 'DB error' }

    const result = await getPlaylistRecommendationPackage('u1', 'p1', 5)

    expect(result).toBeNull()
    expect(recordedRpcCalls).toHaveLength(0)
  })

  it('⚠ boş payload boş dizi döner (null DEĞİL)', async () => {
    // Boş dizi = "öneri yok" (bölüm gizlenir).
    // null = "paket yok" (hazırlanıyor gösterilir). İkisi FARKLI durum.
    mockSingleData = { payload: [] }

    const result = await getPlaylistRecommendationPackage('u1', 'p1', 5)

    expect(result).toEqual([])
    expect(result).not.toBeNull()
  })
})

describe('getPlaylistRecommendations — RPC yolu (catalog + yenile için DURUYOR)', () => {
  it('⚠ RPC çağırır, PAKETE bakmaz', async () => {
    mockRpcData = [
      {
        track_id: 't1',
        title: 'X',
        artists: ['Y'],
        album: null,
        spotify_id: null,
        genres: [],
        play_count: 0,
        reason: 'catalog',
      },
    ]

    const result = await getPlaylistRecommendations('u1', 'p1', 5, 'catalog')

    expect(recordedFromTables).not.toContain('playlist_reco_pkg')
    expect(recordedRpcCalls[0].fn).toBe('get_playlist_recommendations')
    expect(recordedRpcCalls[0].args.p_mode).toBe('catalog')
    expect(result).toHaveLength(1)
  })

  it('RPC hatasında boş dizi döner (sayfa patlamaz)', async () => {
    mockRpcError = { message: 'boom' }

    const result = await getPlaylistRecommendations('u1', 'p1', 5, 'personal')

    expect(result).toEqual([])
  })
})

describe('touchPlaylistViewed', () => {
  it('damga RPC\'sini çağırır', async () => {
    await touchPlaylistViewed('p1')

    expect(recordedRpcCalls[0].fn).toBe('touch_playlist_viewed')
    expect(recordedRpcCalls[0].args.p_playlist_id).toBe('p1')
  })

  it('⚠ hata YUTULUR — sayfayı bloklamaz', async () => {
    rpcMock.mockImplementationOnce(() => {
      throw new Error('boom')
    })

    // Patlamamalı: damga yazılamazsa paket bir gece gecikir, sayfa yine açılır.
    await expect(touchPlaylistViewed('p1')).resolves.toBeUndefined()
  })
})
