import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/auth', () => ({
  requireAuth: vi.fn(async () => ({ id: 'u1' })),
}))

const migratePlaylistMock = vi.fn()
vi.mock('@/lib/migration/engine', () => ({
  migratePlaylist: (...args: unknown[]) => migratePlaylistMock(...args),
  listMigrationJobs: vi.fn(async () => []),
}))

const enqueueMigrationMock = vi.fn()
vi.mock('@/lib/migration/queue', () => ({
  enqueueMigration: (...args: unknown[]) => enqueueMigrationMock(...args),
}))

/**
 * FAZ YT-2: rota artık kapasiteyi ÖLÇÜP karar veriyor.
 *   sığıyorsa  → migratePlaylist (anında, 201)
 *   sığmıyorsa → enqueueMigration (kuyruk, 202)
 */
let trackCount = 5
let capacityToday = 65

const rpcMock = vi.fn(async () => ({ data: capacityToday }))
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn(async () => ({ count: trackCount })),
    })),
    rpc: (...args: unknown[]) => rpcMock(...(args as [])),
  })),
}))

import { POST } from './route'

describe('POST /api/migrate', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    trackCount = 5
    capacityToday = 65
    migratePlaylistMock.mockResolvedValue({
      jobId: 'job-1',
      matched: 5,
      total: 5,
      unmatched: [],
      status: 'completed',
    })
    enqueueMigrationMock.mockResolvedValue({ queueId: 'q-1', totalTracks: 233 })
  })

  it('passes autoSync=true to migratePlaylist when requested', async () => {
    const req = new Request('http://localhost/api/migrate', {
      method: 'POST',
      body: JSON.stringify({
        playlistId: 'a1b2c3d4-e5f6-4789-a012-3456789abcde',
        playlistName: 'My Playlist',
        source: 'spotify',
        target: 'yt_music',
        autoSync: true,
      }),
    })
    const res = await POST(req)

    expect(res.status).toBe(201)
    expect(migratePlaylistMock).toHaveBeenCalledWith(
      'u1',
      'a1b2c3d4-e5f6-4789-a012-3456789abcde',
      'spotify',
      'yt_music',
      'My Playlist',
      { autoSync: true },
    )
  })

  it('defaults autoSync to false when not provided', async () => {
    const req = new Request('http://localhost/api/migrate', {
      method: 'POST',
      body: JSON.stringify({
        playlistId: 'a1b2c3d4-e5f6-4789-a012-3456789abcde',
        playlistName: 'My Playlist',
        source: 'spotify',
        target: 'yt_music',
      }),
    })
    const res = await POST(req)

    expect(res.status).toBe(201)
    expect(migratePlaylistMock).toHaveBeenCalledWith(
      'u1',
      'a1b2c3d4-e5f6-4789-a012-3456789abcde',
      'spotify',
      'yt_music',
      'My Playlist',
      { autoSync: false },
    )
  })
})

/**
 * FAZ YT-2 — asıl davranış değişikliği.
 *
 * ESKİDEN: 50'den uzun yt_music playlist'i REDDEDİLİYORDU ("playlist'ini böl").
 * Efendim'in 233 şarkılık listesi HİÇ taşınamıyordu.
 *
 * ARTIK: kapasiteye sığmıyorsa kuyruğa girer, günlere yayılır.
 */
describe('POST /api/migrate — kuyruk devri', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    migratePlaylistMock.mockResolvedValue({
      jobId: 'job-1', matched: 5, total: 5, unmatched: [], status: 'completed',
    })
    enqueueMigrationMock.mockResolvedValue({ queueId: 'q-1', totalTracks: 233 })
  })

  function req(target = 'yt_music', source = 'spotify') {
    return new Request('http://localhost/api/migrate', {
      method: 'POST',
      body: JSON.stringify({
        playlistId: 'a1b2c3d4-e5f6-4789-a012-3456789abcde',
        playlistName: '233 şarkılık liste',
        source,
        target,
      }),
    })
  }

  it('kapasiteye SIĞMAYAN playlist KUYRUĞA alınır (reddedilmez)', async () => {
    trackCount = 233
    capacityToday = 65

    const res = await POST(req())
    const body = await res.json()

    expect(res.status).toBe(202) // Accepted — kabul edildi, sürüyor
    expect(body.queued).toBe(true)
    expect(body.totalTracks).toBe(233)
    expect(enqueueMigrationMock).toHaveBeenCalled()
    expect(migratePlaylistMock).not.toHaveBeenCalled() // anında taşıma DENENMEZ
  })

  it('kapasiteye SIĞAN playlist ANINDA taşınır (eski davranış korunur)', async () => {
    trackCount = 20
    capacityToday = 65

    const res = await POST(req())

    expect(res.status).toBe(201)
    expect(migratePlaylistMock).toHaveBeenCalled()
    expect(enqueueMigrationMock).not.toHaveBeenCalled()
  })

  it('kapasite SIFIRSA kuyruğa alınır (kullanıcı hata görmez, iş sıraya girer)', async () => {
    trackCount = 10
    capacityToday = 0 // bugünlük kota doldu

    const res = await POST(req())
    const body = await res.json()

    expect(res.status).toBe(202)
    expect(body.queued).toBe(true)
    expect(body.capacityToday).toBe(0)
  })

  it('Spotify hedefinde kota YOK — kuyruk devreye girmez', async () => {
    trackCount = 500 // devasa
    capacityToday = 0

    // yt_music → spotify: kaynak ve hedef FARKLI olmalı (rota 422 atar).
    const res = await POST(req('spotify', 'yt_music'))

    expect(res.status).toBe(201)
    expect(migratePlaylistMock).toHaveBeenCalled()
    expect(enqueueMigrationMock).not.toHaveBeenCalled()
  })
})
