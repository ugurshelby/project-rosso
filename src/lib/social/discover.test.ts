import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('server-only', () => ({}))

const rpc = vi.fn()
const createSignedUrls = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    rpc,
    storage: { from: () => ({ createSignedUrls }) },
  })),
}))

import { getMatchSlots, getSuggestions } from './discover'

/**
 * Plan 10 FAZ 7 — eşleşme/keşif okuma katmanı testleri.
 *
 * ⚠ Neden kritik: bu katman RPC'nin ham satırını UI sözleşmesine çeviriyor.
 * Alan adı kayarsa (`track_pos` ≠ `position` dersi) build/lint/type-check
 * YAKALAMAZ — sessizce yanlış veri veya boş ekran çıkar.
 */

const slotSatiri = {
  candidate_id: 'c1',
  username: 'selin_arslan',
  display_name: 'Selin',
  age: 21,
  bio: 'bio',
  main_photo_path: 'u/1.jpg',
  state: 'active',
  match_type: 'evergreen',
  now_affinity_pct: 61.4,
  evergreen_affinity_pct: 88.7,
  rare_affinity_pct: 40.2,
  now_overlap: 0.56,
  evergreen_overlap: 0.79,
  rare_score: 0.31,
  shared_rare: ['Ahmet Kaya', 'Warkings'],
  shared_artist_count: 105,
  shared_track_count: 212,
}

beforeEach(() => {
  vi.clearAllMocks()
  createSignedUrls.mockResolvedValue({
    data: [{ path: 'u/1.jpg', signedUrl: 'https://imza/1.jpg' }],
  })
})

describe('getMatchSlots', () => {
  it('RPC satırını MatchSlot sözleşmesine çevirir', async () => {
    rpc.mockResolvedValue({ data: [slotSatiri], error: null })
    const r = await getMatchSlots()

    expect(r.available).toBe(true)
    expect(r.slots).toHaveLength(1)
    const s = r.slots[0]!
    expect(s.candidateId).toBe('c1')
    expect(s.matchType).toBe('evergreen')
    expect(s.sharedArtistCount).toBe(105)
    expect(s.sharedTrackCount).toBe(212)
    expect(s.avatarUrl).toBe('https://imza/1.jpg')
  })

  it('hero yüzdesi match_type ile AYNI kulvardan gelir', async () => {
    // ⚠ Üç kulvar ortalanmaz (Efendim kararı 2026-07-13). Hangi kulvar
    // adayı öne çıkardıysa kartın büyük yüzdesi ONUN olmalı.
    rpc.mockResolvedValue({ data: [slotSatiri], error: null })
    const r = await getMatchSlots()
    expect(r.slots[0]!.affinityPct).toBe(89) // evergreen 88.7 → yuvarlanır
  })

  it('üç kulvarın yüzdesi ayrı ayrı taşınır', async () => {
    rpc.mockResolvedValue({ data: [slotSatiri], error: null })
    const s = (await getMatchSlots()).slots[0]!
    expect(s.nowAffinityPct).toBe(61)
    expect(s.evergreenAffinityPct).toBe(89)
    expect(s.rareAffinityPct).toBe(40)
  })

  it('bilinmeyen match_type güvenli varsayılana (now) düşer', async () => {
    rpc.mockResolvedValue({
      data: [{ ...slotSatiri, match_type: 'uydurma' }],
      error: null,
    })
    expect((await getMatchSlots()).slots[0]!.matchType).toBe('now')
  })

  it('fotoğrafı olmayan aday null avatar ile gelir (monogram fallback)', async () => {
    rpc.mockResolvedValue({
      data: [{ ...slotSatiri, main_photo_path: null }],
      error: null,
    })
    expect((await getMatchSlots()).slots[0]!.avatarUrl).toBeNull()
  })

  it('RPC hatası → available:false, ekran patlamaz', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: '42702 ambiguous' } })
    const r = await getMatchSlots()
    expect(r).toEqual({ available: false, slots: [] })
  })

  it('RPC istisna fırlatırsa da yakalanır', async () => {
    rpc.mockRejectedValue(new Error('ağ koptu'))
    const r = await getMatchSlots()
    expect(r.available).toBe(false)
  })

  it('boş slot listesi available:true döner (veri yok ≠ kırık)', async () => {
    // ⚠ Ayrım önemli: "bugün eşleşme yok" ile "sistem bozuk" farklı ekranlar.
    rpc.mockResolvedValue({ data: [], error: null })
    const r = await getMatchSlots()
    expect(r.available).toBe(true)
    expect(r.slots).toEqual([])
  })

  it('shared_rare içindeki bozuk girdiler ayıklanır', async () => {
    rpc.mockResolvedValue({
      data: [{ ...slotSatiri, shared_rare: ['Ahmet Kaya', null, 42, '  ', 'Warkings'] }],
      error: null,
    })
    expect((await getMatchSlots()).slots[0]!.sharedRare).toEqual(['Ahmet Kaya', 'Warkings'])
  })

  it('shared_rare dizi değilse boş dizi döner', async () => {
    rpc.mockResolvedValue({ data: [{ ...slotSatiri, shared_rare: null }], error: null })
    expect((await getMatchSlots()).slots[0]!.sharedRare).toEqual([])
  })
})

describe('getSuggestions', () => {
  const oneriSatiri = {
    candidate_id: 'c2',
    username: 'defne_yildiz',
    display_name: 'Defne',
    age: 22,
    bio: null,
    main_photo_path: null,
    affinity_pct: 99,
    shared_rare: [],
    source: 'contrast',
    shared_artist_count: 105,
    shared_track_count: 212,
  }

  it('zıt kutup kaynağını korur', async () => {
    rpc.mockResolvedValue({ data: [oneriSatiri], error: null })
    const r = await getSuggestions()
    expect(r.suggestions[0]!.source).toBe('contrast')
  })

  it('bilinmeyen kaynak `social` varsayılanına düşer', async () => {
    rpc.mockResolvedValue({ data: [{ ...oneriSatiri, source: 'uydurma' }], error: null })
    expect((await getSuggestions()).suggestions[0]!.source).toBe('social')
  })

  it('limit RPC parametresine geçirilir', async () => {
    rpc.mockResolvedValue({ data: [], error: null })
    await getSuggestions(7)
    expect(rpc).toHaveBeenCalledWith('get_suggestions', { p_limit: 7 })
  })

  it('ortak sayı alanları eksikse 0 olur (NaN sızmaz)', async () => {
    rpc.mockResolvedValue({
      data: [{ ...oneriSatiri, shared_artist_count: null, shared_track_count: undefined }],
      error: null,
    })
    const s = (await getSuggestions()).suggestions[0]!
    expect(s.sharedArtistCount).toBe(0)
    expect(s.sharedTrackCount).toBe(0)
  })

  it('RPC hatası → available:false', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'forbidden' } })
    expect(await getSuggestions()).toEqual({ available: false, suggestions: [] })
  })
})
