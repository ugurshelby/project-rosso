// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/auth', () => ({
  getCurrentUser: vi.fn(),
}))
vi.mock('@/lib/crypto/token-cipher', () => ({
  encrypt: vi.fn((v: string) => `enc:${v}`),
}))

const upsertMock = vi.fn(() => Promise.resolve({ error: null }))
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(() => Promise.resolve({
    from: vi.fn(() => ({ upsert: upsertMock })),
  })),
}))

const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

import { POST } from './route'
import { getCurrentUser } from '@/lib/auth'
import { encrypt } from '@/lib/crypto/token-cipher'

function makeRequest(body: unknown) {
  return new Request('http://localhost/api/yt-music/device/poll', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  process.env.YT_WORKER_URL = 'https://worker.example.com'
})

describe('POST /api/yt-music/device/poll', () => {
  it('returns 401 when unauthenticated', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    const res = await POST(makeRequest({ device_code: 'dev-1' }) as never)
    expect(res.status).toBe(401)
  })

  it('returns 422 when device_code missing', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({ id: 'user-1' } as never)
    const res = await POST(makeRequest({}) as never)
    expect(res.status).toBe(422)
  })

  it('returns pending status without touching DB', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({ id: 'user-1' } as never)
    mockFetch.mockResolvedValue({ ok: true, json: async () => ({ status: 'pending' }) })

    const res = await POST(makeRequest({ device_code: 'dev-1' }) as never)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.status).toBe('pending')
    expect(upsertMock).not.toHaveBeenCalled()
  })

  it('encrypts tokens and upserts platform_connections on success', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({ id: 'user-1' } as never)
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        status: 'success',
        access_token: 'acc-1',
        refresh_token: 'ref-1',
        expires_in: 3600,
      }),
    })

    const res = await POST(makeRequest({ device_code: 'dev-1' }) as never)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.status).toBe('success')
    expect(encrypt).toHaveBeenCalledWith('acc-1')
    expect(encrypt).toHaveBeenCalledWith('ref-1')
    expect(upsertMock).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: 'user-1',
        platform: 'yt_music',
        access_token: 'enc:acc-1',
        refresh_token: 'enc:ref-1',
        is_active: true,
      }),
      expect.objectContaining({ onConflict: 'user_id,platform' }),
    )
  })
})
