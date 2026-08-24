// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { User } from '@supabase/supabase-js'

vi.mock('@/lib/auth', () => ({
  apiAuth: vi.fn(),
}))
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}))

import { POST, DELETE, GET } from './route'
import { apiAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

const routeContext = { params: Promise.resolve({ id: 'pl1' }) }

function makeRequest(method: string, body?: unknown): Request {
  return new Request('http://localhost/api/playlists/pl1/sync-rule', {
    method,
    body: body ? JSON.stringify(body) : undefined,
  })
}

function mockAuthOk(id = 'u1'): void {
  vi.mocked(apiAuth).mockResolvedValue({ ok: true, user: { id } as User })
}

function mockAuthFail(): void {
  vi.mocked(apiAuth).mockResolvedValue({
    ok: false,
    response: Response.json({ error: 'Giriş yapmalısın.' }, { status: 401 }),
  })
}

describe('POST /api/playlists/[id]/sync-rule', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns 401 when not authenticated', async () => {
    mockAuthFail()
    const res = await POST(makeRequest('POST', { targetPlatforms: ['spotify'] }), routeContext)
    expect(res.status).toBe(401)
  })

  it('returns 404 when playlist not found / not owned', async () => {
    mockAuthOk()
    const chain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: null }),
    }
    vi.mocked(createClient).mockResolvedValue(
      { from: vi.fn(() => chain) } as unknown as Awaited<ReturnType<typeof createClient>>,
    )
    const res = await POST(makeRequest('POST', { targetPlatforms: ['spotify'] }), routeContext)
    expect(res.status).toBe(404)
  })

  it('returns 400 for invalid JSON body', async () => {
    mockAuthOk()
    const chain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: { id: 'pl1', platform: 'spotify' } }),
    }
    vi.mocked(createClient).mockResolvedValue(
      { from: vi.fn(() => chain) } as unknown as Awaited<ReturnType<typeof createClient>>,
    )
    const badReq = new Request('http://localhost/api/playlists/pl1/sync-rule', {
      method: 'POST',
      body: '{not json',
    })
    const res = await POST(badReq, routeContext)
    expect(res.status).toBe(400)
  })

  it('returns 422 for invalid targetPlatforms', async () => {
    mockAuthOk()
    const chain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: { id: 'pl1', platform: 'spotify' } }),
    }
    vi.mocked(createClient).mockResolvedValue(
      { from: vi.fn(() => chain) } as unknown as Awaited<ReturnType<typeof createClient>>,
    )
    const res = await POST(makeRequest('POST', { targetPlatforms: [] }), routeContext)
    expect(res.status).toBe(422)
  })

  it('rejects when active sync rule limit (10) is reached for a NEW rule', async () => {
    mockAuthOk()
    let call = 0
    const client = {
      from: vi.fn(() => {
        call++
        if (call === 1) {
          // playlist ownership check
          return {
            select: vi.fn().mockReturnThis(),
            eq: vi.fn().mockReturnThis(),
            single: vi.fn().mockResolvedValue({ data: { id: 'pl1', platform: 'spotify' } }),
          }
        }
        // count active rules (excluding this playlist)
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          neq: vi.fn().mockResolvedValue({ count: 10 }),
        }
      }),
    }
    vi.mocked(createClient).mockResolvedValue(client as unknown as Awaited<ReturnType<typeof createClient>>)

    const res = await POST(makeRequest('POST', { targetPlatforms: ['spotify'], enabled: true }), routeContext)
    expect(res.status).toBe(422)
    const json = await res.json()
    expect(json.error).toMatch(/sınırına ulaştın/)
  })

  it('allows update within limit and upserts sync rule', async () => {
    mockAuthOk()
    let call = 0
    const upsertMock = vi.fn().mockReturnThis()
    const selectAfterUpsert = vi.fn().mockReturnThis()
    const singleAfterUpsert = vi.fn().mockResolvedValue({
      data: { id: 'rule-1', target_platforms: ['spotify'], conflict_policy: 'source_wins', enabled: true },
      error: null,
    })
    const client = {
      from: vi.fn(() => {
        call++
        if (call === 1) {
          return {
            select: vi.fn().mockReturnThis(),
            eq: vi.fn().mockReturnThis(),
            single: vi.fn().mockResolvedValue({ data: { id: 'pl1', platform: 'spotify' } }),
          }
        }
        if (call === 2) {
          return {
            select: vi.fn().mockReturnThis(),
            eq: vi.fn().mockReturnThis(),
            neq: vi.fn().mockResolvedValue({ count: 3 }),
          }
        }
        return { upsert: upsertMock, select: selectAfterUpsert, single: singleAfterUpsert }
      }),
    }
    vi.mocked(createClient).mockResolvedValue(client as unknown as Awaited<ReturnType<typeof createClient>>)

    const res = await POST(makeRequest('POST', { targetPlatforms: ['spotify'], conflictPolicy: 'union' }), routeContext)
    const json = await res.json()

    expect(res.status).toBe(201)
    expect(json.rule.id).toBe('rule-1')
    expect(upsertMock).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: 'u1',
        playlist_id: 'pl1',
        target_platforms: ['spotify'],
        conflict_policy: 'union',
        enabled: true,
      }),
      { onConflict: 'user_id,playlist_id' },
    )
  })

  it('does not count disabling an existing rule against the limit', async () => {
    mockAuthOk()
    let call = 0
    const client = {
      from: vi.fn(() => {
        call++
        if (call === 1) {
          return {
            select: vi.fn().mockReturnThis(),
            eq: vi.fn().mockReturnThis(),
            single: vi.fn().mockResolvedValue({ data: { id: 'pl1', platform: 'spotify' } }),
          }
        }
        if (call === 2) {
          return {
            select: vi.fn().mockReturnThis(),
            eq: vi.fn().mockReturnThis(),
            neq: vi.fn().mockResolvedValue({ count: 10 }),
          }
        }
        return {
          upsert: vi.fn().mockReturnThis(),
          select: vi.fn().mockReturnThis(),
          single: vi.fn().mockResolvedValue({ data: { id: 'rule-1', enabled: false }, error: null }),
        }
      }),
    }
    vi.mocked(createClient).mockResolvedValue(client as unknown as Awaited<ReturnType<typeof createClient>>)

    // enabled: false → limit kontrolü atlanır (kural kapatılıyor, yeni aktif kural değil).
    const res = await POST(makeRequest('POST', { targetPlatforms: ['spotify'], enabled: false }), routeContext)
    expect(res.status).toBe(201)
  })
})

describe('DELETE /api/playlists/[id]/sync-rule', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns 401 when not authenticated', async () => {
    mockAuthFail()
    const res = await DELETE(makeRequest('DELETE'), routeContext)
    expect(res.status).toBe(401)
  })

  it('deletes rule scoped to user_id + playlist_id', async () => {
    mockAuthOk()
    const eqMock = vi.fn()
    eqMock.mockImplementation(function (this: unknown) {
      return this
    })
    const chain = { delete: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis() }
    // Son eq sonrası Promise resolve etmeli — chain'i thenable yapalım.
    const thenable = Object.assign(chain, {
      then: (resolve: (v: { error: null }) => void) => resolve({ error: null }),
    })
    vi.mocked(createClient).mockResolvedValue(
      { from: vi.fn(() => thenable) } as unknown as Awaited<ReturnType<typeof createClient>>,
    )

    const res = await DELETE(makeRequest('DELETE'), routeContext)
    expect(res.status).toBe(200)
    expect(chain.eq).toHaveBeenCalledWith('user_id', 'u1')
    expect(chain.eq).toHaveBeenCalledWith('playlist_id', 'pl1')
  })
})

describe('GET /api/playlists/[id]/sync-rule', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns 401 when not authenticated', async () => {
    mockAuthFail()
    const res = await GET(makeRequest('GET'), routeContext)
    expect(res.status).toBe(401)
  })

  it('returns null rule when none exists (not 404)', async () => {
    mockAuthOk()
    const chain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: null }),
    }
    vi.mocked(createClient).mockResolvedValue(
      { from: vi.fn(() => chain) } as unknown as Awaited<ReturnType<typeof createClient>>,
    )
    const res = await GET(makeRequest('GET'), routeContext)
    const json = await res.json()
    expect(res.status).toBe(200)
    expect(json.rule).toBeNull()
  })
})
