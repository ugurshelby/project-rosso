import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('server-only', () => ({}))
vi.mock('@/lib/observability/logger', () => ({ systemLog: vi.fn() }))

const rpc = vi.fn()
const order = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    rpc,
    from: () => ({ select: () => ({ eq: () => ({ order }) }) }),
  })),
}))

import {
  getJourneyLockStatus,
  getJourneyMilestones,
  getJourneyNarratives,
  getJourneySurveyState,
  getJourneyYears,
} from './read'

beforeEach(() => {
  vi.clearAllMocks()
  order.mockResolvedValue({ data: [] })
  rpc.mockResolvedValue({ data: [], error: null })
})

describe('getJourneyLockStatus', () => {
  // 2026-07-14: kilit artık ritüelin 5 sabit sorusu üzerinden (plan §1.2) —
  // eski "yıllık recap izlendi + anket dolu" alanları kalktı.
  it('RPC sonucunu okur', async () => {
    rpc.mockResolvedValue({
      data: [{ unlocked: true, questions_total: 5, questions_answered: 5 }],
      error: null,
    })
    expect(await getJourneyLockStatus('u1')).toEqual({
      unlocked: true, questionsTotal: 5, questionsAnswered: 5,
    })
  })

  it('eksik ilerlemeyi bildirir (UI dürüst "şu kadar kaldı" gösterebilsin)', async () => {
    rpc.mockResolvedValue({
      data: [{ unlocked: false, questions_total: 5, questions_answered: 2 }],
      error: null,
    })
    const s = await getJourneyLockStatus('u1')
    expect(s.unlocked).toBe(false)
    expect(s.questionsAnswered).toBe(2)
  })

  it('HATA durumunda KİLİTLİ kalır (fail-open güvenlik hatası olurdu)', async () => {
    rpc.mockResolvedValue({ data: null, error: new Error('db down') })
    expect((await getJourneyLockStatus('u1')).unlocked).toBe(false)
  })
})

describe('getJourneySurveyState', () => {
  /**
   * Efendim'in 2017 (14 dinleme) / 2018 (0) / 2019 (73) yılları RPC'den HİÇ
   * dönmez — eşiği geçemezler. "Olmayan verinin üstüne soru sorulmaz."
   */
  it('yalnız veri yeterli yılları döner', async () => {
    rpc.mockResolvedValue({
      data: [
        { year: 2020, answered: false, play_count: 10432 },
        { year: 2023, answered: true, play_count: 30537 },
      ],
      error: null,
    })
    const s = await getJourneySurveyState('u1')
    expect(s).toEqual([
      { year: 2020, answered: false, playCount: 10432 },
      { year: 2023, answered: true, playCount: 30537 },
    ])
  })

  it('hata durumunda boş liste (çökmez)', async () => {
    rpc.mockResolvedValue({ data: null, error: new Error('boom') })
    expect(await getJourneySurveyState('u1')).toEqual([])
  })
})

describe('getJourneyYears', () => {
  const row = {
    year: 2023,
    play_count: 30537,
    track_count: 4099,
    artist_count: 1583,
    new_artist_count: 885,
    discovery_rate: 0.5591,
    loyalty: 7.45,
    dominant_genre: 'Hip-Hop',
    genre_label: 'Hip-Hop',
    genre_variety: 50,
    dominant_share: 0.2134,
    genre_breakdown: [{ label: 'Hip-Hop', share: 0.2134 }],
    is_breakpoint: false,
    top_track_title: 'Vazgeçtim Senden',
    top_track_artist: 'Mavi Gri',
    top_track_plays: 120,
  }

  it('sinyalleri okur — tür HERO sade (Eklektik ön eki YOK)', async () => {
    rpc.mockResolvedValue({ data: [row], error: null })
    const [y] = await getJourneyYears('u1')
    expect(y!.genreLabel).toBe('Hip-Hop')
    expect(y!.genreLabel).not.toContain('Eklektik')
    expect(y!.genreVariety).toBe(50)
    expect(y!.discoveryRate).toBeCloseTo(0.5591)
    expect(y!.topTrack).toEqual({ title: 'Vazgeçtim Senden', artist: 'Mavi Gri', plays: 120 })
  })

  it('kırılım listesi boş gelirse çökmez', async () => {
    rpc.mockResolvedValue({ data: [{ ...row, genre_breakdown: null }], error: null })
    expect((await getJourneyYears('u1'))[0]!.genreBreakdown).toEqual([])
  })

  it('yılın şarkısı yoksa null (uydurmaz)', async () => {
    rpc.mockResolvedValue({ data: [{ ...row, top_track_title: null }], error: null })
    expect((await getJourneyYears('u1'))[0]!.topTrack).toBeNull()
  })
})

describe('getJourneyMilestones', () => {
  it('anket yoksa boş liste', async () => {
    expect(await getJourneyMilestones('u1')).toEqual([])
  })

  it('YIL BAZLI çoklu seçim okur', async () => {
    order.mockResolvedValue({
      data: [
        { year: 2023, career: ['chaotic', 'searching'], love: ['complicated'],
          social: ['selective'], vibe: ['discovery'] },
      ],
    })
    const [m] = await getJourneyMilestones('u1')
    expect(m!.year).toBe(2023)
    expect(m!.career).toEqual(['chaotic', 'searching'])
  })
})

describe('getJourneyNarratives', () => {
  it('anket yoksa boş harita (uydurma anlatı YAZMAYIZ)', async () => {
    expect((await getJourneyNarratives('u1')).size).toBe(0)
  })

  it('her yıl için anlatı üretir; anket cevapları BİREBİR geçmez (Gizli Matris)', async () => {
    order.mockResolvedValue({
      data: [
        { year: 2023, career: ['searching'], love: ['stormy'],
          social: ['selective'], vibe: ['transformation'] },
      ],
    })
    const map = await getJourneyNarratives('u1')
    const text = map.get(2023)!
    expect(text.length).toBeGreaterThan(200)

    // Kullanıcı "searching" seçti diye metinde "searching" YAZMAZ.
    for (const preset of ['searching', 'stormy', 'selective', 'transformation']) {
      expect(text.toLowerCase()).not.toContain(preset)
    }
  })

  it('aynı cevaplar aynı anlatıyı verir (deterministik)', async () => {
    order.mockResolvedValue({
      data: [
        { year: 2024, career: ['focused'], love: ['peaceful'],
          social: ['crowded'], vibe: ['pause'] },
      ],
    })
    const a = (await getJourneyNarratives('u1')).get(2024)
    const b = (await getJourneyNarratives('u1')).get(2024)
    expect(a).toBe(b)
  })
})
