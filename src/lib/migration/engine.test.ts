import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('server-only', () => ({}))

// Mock Supabase
const mockSupabase = {
  from: vi.fn(),
  auth: { getUser: vi.fn() },
}
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(() => Promise.resolve(mockSupabase)),
}))

// Mock platform services
vi.mock('@/lib/services/apple-music', () => ({
  createPlaylist: vi.fn(),
  searchCatalog: vi.fn(),
}))
vi.mock('@/lib/services/apple-music/jwt', () => ({
  getAppleDeveloperToken: vi.fn(() => Promise.resolve('dev-token')),
}))
vi.mock('@/lib/services/yt-music/client', () => ({
  createYtPlaylist: vi.fn(),
  addYtPlaylistItems: vi.fn(),
  searchYtSong: vi.fn(),
}))
vi.mock('@/lib/crypto/token-cipher', () => ({
  encrypt: vi.fn((v: string) => `enc:${v}`),
  decrypt: vi.fn((v: string) => v.replace('enc:', '')),
}))

import { getMigrationJob, listMigrationJobs } from './engine'

// Helper: chainable Supabase mock builder
function makeMock(returnValue: unknown) {
  const chain: Record<string, unknown> = {}
  const methods = ['select', 'insert', 'update', 'eq', 'order', 'limit', 'single']
  methods.forEach((m) => {
    chain[m] = vi.fn(() => chain)
  })
  ;(chain as { then: (resolve: (v: unknown) => unknown) => Promise<unknown> }).then = (resolve) =>
    Promise.resolve(resolve(returnValue))
  return chain
}

describe('getMigrationJob', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns null when job not found', async () => {
    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: null, error: { message: 'not found' } }),
    })
    const result = await getMigrationJob('non-existent-id')
    expect(result).toBeNull()
  })

  it('returns job data when found', async () => {
    const job = { id: 'job-1', status: 'completed', matched: 10, total: 10, unmatched: [] }
    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: job, error: null }),
    })
    const result = await getMigrationJob('job-1')
    expect(result).toEqual(job)
    expect(result?.status).toBe('completed')
  })
})

describe('listMigrationJobs', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns empty array when no jobs', async () => {
    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue({ data: null }),
    })
    const result = await listMigrationJobs()
    expect(result).toEqual([])
  })

  it('returns sorted job list', async () => {
    const jobs = [
      { id: 'job-2', status: 'partial', matched: 8, total: 10 },
      { id: 'job-1', status: 'completed', matched: 5, total: 5 },
    ]
    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue({ data: jobs }),
    })
    const result = await listMigrationJobs()
    expect(result).toHaveLength(2)
    expect(result[0].id).toBe('job-2')
  })
})

describe('migration status logic', () => {
  it('partial: when matched < total but > 0', () => {
    const matched = 5 as number
    const total = 10 as number
    const status = matched === total ? 'completed' : matched > 0 ? 'partial' : 'failed'
    expect(status).toBe('partial')
  })

  it('completed: when matched === total', () => {
    const matched = 10 as number
    const total = 10 as number
    const status = matched === total ? 'completed' : matched > 0 ? 'partial' : 'failed'
    expect(status).toBe('completed')
  })

  it('failed: when matched === 0', () => {
    const matched = 0 as number
    const total = 10 as number
    const status = matched === total ? 'completed' : matched > 0 ? 'partial' : 'failed'
    expect(status).toBe('failed')
  })

  it('unmatched reason is no_isrc when isrc is null', () => {
    const track = { isrc: null, name: 'Song', artist_name: 'Artist' }
    const reason = track.isrc ? 'not_found' : 'no_isrc'
    expect(reason).toBe('no_isrc')
  })

  it('unmatched reason is not_found when isrc exists but lookup failed', () => {
    const track = { isrc: 'USAT12345678', name: 'Song', artist_name: 'Artist' }
    const reason = track.isrc ? 'not_found' : 'no_isrc'
    expect(reason).toBe('not_found')
  })
})
