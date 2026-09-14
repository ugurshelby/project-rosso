import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('server-only', () => ({}))

const rpc = vi.fn()
const createSignedUrls = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    rpc,
    storage: { from: () => ({ createSignedUrls }) },
  })),
  createServiceClient: vi.fn(async () => ({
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
  // ⚠ FAZ EŞLEŞME-V2 (2026-08-10): kulvarlar kaldırıldı, motor tek skor
  //   üretiyor. Yeni partiler `'score'` taşır.
  match_type: 'score',
  // ⚠ Üç kolon da AYNI değeri taşır (0261). Eskiden fixture 61.4/88.7/40.2
  //   gibi ONDALIK değerler kullanıyordu; ÖLÇÜLDÜ: `_affinity_pct_v2`
  //   **integer** döndürüyor, ondalık gelmesi imkânsız.
  now_affinity_pct: 89,
  evergreen_affinity_pct: 89,
  rare_affinity_pct: 89,
  // ⚠ FAZ 4'ten beri bu kolonlar ORTAK SAYISI taşır (eski: şerit örtüşmesi).
  now_overlap: 212,
  evergreen_overlap: 105,
  rare_score: 0,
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
    expect(s.matchType).toBe('score')
    expect(s.sharedArtistCount).toBe(105)
    expect(s.sharedTrackCount).toBe(212)
    expect(s.avatarUrl).toBe('https://imza/1.jpg')
  })

  it('yüzde RPC çıktısından OLDUĞU GİBİ taşınır (yeniden hesaplanmaz)', async () => {
    // ⚠ Tek gösterim kaynağı kuralı: yüzde DB'de üretilir, istemci
    //   dokunmaz. 2026-08-07'de istemci ham skordan üretince herkes %1
    //   çıkmıştı.
    rpc.mockResolvedValue({ data: [slotSatiri], error: null })
    const r = await getMatchSlots()
    expect(r.slots[0]!.affinityPct).toBe(89)
  })

  it('🔴 ortak nokta yoksa yüzde NULL gelir — "%0" GÖSTERİLMEZ', async () => {
    // FAZ EŞLEŞME-V2 kırmızı çizgisi: eski sistemde ortak şarkısı olmayan
    // 351 çift ortalama %45 uyum görüyordu (davranış tek başına
    // konuşuyordu). `Math.round(null)` **0** verir — o yüzden
    // dönüştürülmüyor; null null kalmalı.
    rpc.mockResolvedValue({
      data: [{
        ...slotSatiri,
        now_affinity_pct: null,
        evergreen_affinity_pct: null,
        rare_affinity_pct: null,
      }],
      error: null,
    })
    const s = (await getMatchSlots()).slots[0]!
    expect(s.affinityPct).toBeNull()
    expect(s.nowAffinityPct).toBeNull()
  })

  it('match_type `score` korunur (kulvarlar kaldırıldı)', async () => {
    rpc.mockResolvedValue({ data: [slotSatiri], error: null })
    expect((await getMatchSlots()).slots[0]!.matchType).toBe('score')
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

  it('kaynak eşlemesi: social_2/social_3 → social, gerisi → contrast', async () => {
    // ⚠ FAZ EŞLEŞME-V2 (0260): kaynak artık 'social_2' | 'social_3' |
    //   'behavior'. Eski 'contrast' değeri ÜRETİLMİYOR. Sosyal çevreden
    //   gelmeyen her şey keşif kovasına düşer.
    for (const [kaynak, beklenen] of [
      ['social_2', 'social'],
      ['social_3', 'social'],
      ['behavior', 'contrast'],
      ['uydurma', 'contrast'],
    ] as const) {
      rpc.mockResolvedValue({ data: [{ ...oneriSatiri, source: kaynak }], error: null })
      expect((await getSuggestions()).suggestions[0]!.source).toBe(beklenen)
    }
  })

  it('🔴 öneride uyum yüzdesi HER ZAMAN null', async () => {
    // Öneride müzik örtüşmesi ölçülmüyor; sosyal yakınlık + dinleme
    // alışkanlığı ölçülüyor. Yüzde basmak "zevkiniz %X uyuşuyor"
    // yanılgısı üretirdi.
    rpc.mockResolvedValue({ data: [{ ...oneriSatiri, affinity_pct: null }], error: null })
    expect((await getSuggestions()).suggestions[0]!.affinityPct).toBeNull()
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
