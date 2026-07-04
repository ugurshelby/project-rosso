// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/auth', () => ({
  getCurrentUser: vi.fn(),
}))

const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

import { POST } from './route'
import { getCurrentUser } from '@/lib/auth'

beforeEach(() => {
  vi.clearAllMocks()
  process.env.YT_WORKER_URL = 'https://worker.example.com'
})

describe('POST /api/yt-music/device/start', () => {
  it('returns 401 when unauthenticated', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    const res = await POST()
    expect(res.status).toBe(401)
  })

  it('proxies to worker and returns device code details', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({ id: 'user-1' } as never)
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        device_code: 'dev-1',
        user_code: 'ABCD-1234',
        verification_url: 'https://www.google.com/device',
        expires_in: 1800,
        interval: 5,
      }),
    })

    const res = await POST()
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.user_code).toBe('ABCD-1234')
    expect(mockFetch).toHaveBeenCalledWith(
      'https://worker.example.com/yt/oauth/device/start',
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('returns 502 when worker unavailable', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({ id: 'user-1' } as never)
    mockFetch.mockRejectedValue(new Error('connect failed'))

    const res = await POST()
    expect(res.status).toBe(502)
  })
})
