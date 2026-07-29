import { describe, it, expect, vi, beforeEach } from 'vitest'

const rpcMock = vi.fn()

vi.mock('server-only', () => ({}))
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ rpc: rpcMock }),
}))
// react cache() sunucu bağlamı ister; testte kimlik fonksiyonu yeter.
vi.mock('react', async () => {
  const actual = await vi.importActual<typeof import('react')>('react')
  return { ...actual, cache: <T,>(fn: T) => fn }
})

const { getPhaseState, isRouteUnlocked } = await import('./read')

function row(over: Partial<Record<string, unknown>> = {}) {
  return {
    phase: 3,
    is_override: false,
    natural_phase: 3,
    has_account_data: false,
    has_technical_log: false,
    processing: false,
    ...over,
  }
}

beforeEach(() => rpcMock.mockReset())

describe('getPhaseState', () => {
  it('Faz 1: hiçbir yetenek açık değil', async () => {
    rpcMock.mockResolvedValue({ data: [row({ phase: 1, natural_phase: 1 })], error: null })
    const s = await getPhaseState('u1')
    expect(s.phase).toBe(1)
    expect(s.capabilities.canSeePlaylists).toBe(false)
    expect(s.capabilities.canSeeRecap).toBe(false)
  })

  it('Faz 2: playlist/beğeni açılır, recap/taste KAPALI', async () => {
    rpcMock.mockResolvedValue({ data: [row({ phase: 2, natural_phase: 2 })], error: null })
    const s = await getPhaseState('u1')
    expect(s.capabilities.canSeePlaylists).toBe(true)
    expect(s.capabilities.canLikeTracks).toBe(true)
    expect(s.capabilities.canSeeRecap).toBe(false)
    expect(s.capabilities.canSeeTaste).toBe(false)
  })

  it('Faz 3: recap/taste/geçmiş açılır, Faz 4 yetenekleri KAPALI', async () => {
    rpcMock.mockResolvedValue({ data: [row()], error: null })
    const s = await getPhaseState('u1')
    expect(s.capabilities.canSeeRecap).toBe(true)
    expect(s.capabilities.canSeeHistory).toBe(true)
    expect(s.capabilities.canSeeLikedSongs).toBe(false)
    expect(s.capabilities.canSeeCar).toBe(false)
  })

  it('Faz 4: hepsi açık', async () => {
    rpcMock.mockResolvedValue({
      data: [row({ phase: 4, natural_phase: 4, has_account_data: true, has_technical_log: true })],
      error: null,
    })
    const s = await getPhaseState('u1')
    expect(s.capabilities.canSeeLikedSongs).toBe(true)
    expect(s.capabilities.canSeePlaylistTimeline).toBe(true)
    expect(s.partialPhase4).toBe(false)
  })

  it('partialPhase4: yalnız BİR ZIP varsa true (Faz 4 açılmaz)', async () => {
    rpcMock.mockResolvedValue({
      data: [row({ phase: 3, natural_phase: 3, has_account_data: true, has_technical_log: false })],
      error: null,
    })
    const s = await getPhaseState('u1')
    expect(s.partialPhase4).toBe(true)
    expect(s.phase).toBe(3)
    expect(s.capabilities.canSeeLikedSongs).toBe(false)
  })

  it('override: görünen faz düşer ama naturalPhase gerçeği korur (Ferzan senaryosu)', async () => {
    rpcMock.mockResolvedValue({
      data: [row({ phase: 2, is_override: true, natural_phase: 3 })],
      error: null,
    })
    const s = await getPhaseState('ferzan')
    expect(s.phase).toBe(2)
    expect(s.naturalPhase).toBe(3)
    expect(s.isOverride).toBe(true)
    // Veri duruyor ama UI kilitli:
    expect(s.capabilities.canSeeRecap).toBe(false)
  })

  it('RPC hatasında EN KISITLI hâle düşer (açık kalmaktansa kapalı)', async () => {
    rpcMock.mockResolvedValue({ data: null, error: { message: 'boom' } })
    const s = await getPhaseState('u1')
    expect(s.phase).toBe(1)
    expect(s.capabilities.canSeeRecap).toBe(false)
  })

  it('boş dizi dönerse de fallback', async () => {
    rpcMock.mockResolvedValue({ data: [], error: null })
    expect((await getPhaseState('u1')).phase).toBe(1)
  })

  it('processing bayrağı taşınır', async () => {
    rpcMock.mockResolvedValue({ data: [row({ processing: true })], error: null })
    expect((await getPhaseState('u1')).processing).toBe(true)
  })
})

describe('isRouteUnlocked', () => {
  const state = (phase: 1 | 2 | 3 | 4) => ({
    phase,
    isOverride: false,
    naturalPhase: phase,
    partialPhase4: false,
    processing: false,
    capabilities: {
      canSeePlaylists: phase >= 2,
      canLikeTracks: phase >= 2,
      canSeeRecap: phase >= 3,
      canSeeTaste: phase >= 3,
      canSeeHistory: phase >= 3,
      canSeeMood: phase >= 3,
      canSeeJourney: phase >= 3,
      canSeeLikedSongs: phase >= 4,
      canSeePlaylistTimeline: phase >= 4,
      canSeeCar: phase >= 4,
    },
  })

  it('Faz 2 kullanıcısı /recap göremez, /playlists görür', () => {
    expect(isRouteUnlocked('/recap', state(2))).toBe(false)
    expect(isRouteUnlocked('/playlists', state(2))).toBe(true)
  })

  it('Faz 3 kullanıcısı /recap ve /gecmis görür', () => {
    expect(isRouteUnlocked('/recap', state(3))).toBe(true)
    expect(isRouteUnlocked('/gecmis', state(3))).toBe(true)
  })

  it('haritada olmayan rota her zaman açık (/dashboard, /settings)', () => {
    expect(isRouteUnlocked('/dashboard', state(1))).toBe(true)
    expect(isRouteUnlocked('/settings', state(1))).toBe(true)
  })
})
