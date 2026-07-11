import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('server-only', () => ({}))
vi.mock('@/lib/observability/logger', () => ({ systemLog: vi.fn() }))

const rpc = vi.fn()
const maybeSingle = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    rpc,
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle }) }) }),
  })),
}))

import {
  getJourneyLockStatus,
  getJourneyMilestones,
  getJourneyNarrativeText,
} from './read'

beforeEach(() => {
  vi.clearAllMocks()
  maybeSingle.mockResolvedValue({ data: null })
})

describe('getJourneyLockStatus', () => {
  it('RPC sonucunu okur', async () => {
    rpc.mockResolvedValue({
      data: [{ unlocked: true, yearly_total: 10, yearly_viewed: 10, milestones_answered: true }],
      error: null,
    })
    const s = await getJourneyLockStatus('u1')
    expect(s).toEqual({
      unlocked: true, yearlyTotal: 10, yearlyViewed: 10, milestonesAnswered: true,
    })
  })

  it('eksik ilerlemeyi bildirir (UI dürüst "şu kadar kaldı" gösterebilsin)', async () => {
    rpc.mockResolvedValue({
      data: [{ unlocked: false, yearly_total: 10, yearly_viewed: 3, milestones_answered: false }],
      error: null,
    })
    const s = await getJourneyLockStatus('u1')
    expect(s.unlocked).toBe(false)
    expect(s.yearlyViewed).toBe(3)
    expect(s.yearlyTotal).toBe(10)
  })

  it('HATA durumunda KİLİTLİ kalır (fail-open güvenlik hatası olurdu)', async () => {
    rpc.mockResolvedValue({ data: null, error: new Error('db down') })
    const s = await getJourneyLockStatus('u1')
    expect(s.unlocked).toBe(false)
  })
})

describe('getJourneyMilestones', () => {
  it('anket cevaplanmamışsa null', async () => {
    expect(await getJourneyMilestones('u1')).toBeNull()
  })

  it('cevapları okur', async () => {
    maybeSingle.mockResolvedValue({
      data: { career: 'searching', love: 'stormy', social: 'selective', vibe: 'transformation' },
    })
    expect(await getJourneyMilestones('u1')).toEqual({
      career: 'searching', love: 'stormy', social: 'selective', vibe: 'transformation',
    })
  })
})

describe('getJourneyNarrativeText', () => {
  it('anket yoksa null döner (uydurma anlatı YAZMAYIZ)', async () => {
    expect(await getJourneyNarrativeText('u1')).toBeNull()
  })

  it('anketten gerçek anlatı üretir (motor bağlandı)', async () => {
    maybeSingle.mockResolvedValue({
      data: { career: 'searching', love: 'stormy', social: 'selective', vibe: 'transformation' },
    })
    const text = await getJourneyNarrativeText('u1')
    expect(text).toBeTruthy()
    expect(text!.length).toBeGreaterThan(200) // birleşik anlatı 95-180 kelime hedefi

    // Gizli Matris (§5.3): anket cevapları anlatıda BİREBİR geçmemeli.
    // Kullanıcı "searching" seçti diye metinde "searching" yazmaz.
    for (const preset of ['searching', 'stormy', 'selective', 'transformation']) {
      expect(text!.toLowerCase()).not.toContain(preset)
    }
  })

  it('aynı cevaplar aynı anlatıyı verir (deterministik)', async () => {
    maybeSingle.mockResolvedValue({
      data: { career: 'focused', love: 'peaceful', social: 'crowded', vibe: 'pause' },
    })
    const a = await getJourneyNarrativeText('u1')
    const b = await getJourneyNarrativeText('u1')
    expect(a).toBe(b)
  })
})
