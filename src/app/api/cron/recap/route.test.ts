import { describe, it, expect, vi, beforeEach } from 'vitest'
import { POST } from './route'
import { NextRequest } from 'next/server'

vi.mock('@/lib/supabase/server', () => ({
  createServiceClient: vi.fn(),
}))

vi.mock('@/lib/services/recap-generator', () => ({
  generateUserRecaps: vi.fn(),
}))

describe('/api/cron/recap', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    delete process.env.CRON_SECRET
    delete process.env.WORKER_SHARED_SECRET
  })

  it('returns 500 when neither CRON_SECRET nor WORKER_SHARED_SECRET is set', async () => {
    const req = new NextRequest('http://localhost/api/cron/recap', {
      method: 'POST',
      headers: { Authorization: 'Bearer test-key' },
    })

    const res = await POST(req)
    expect(res.status).toBe(500)
    const json = await res.json()
    expect(json.error).toMatch(/CRON_SECRET missing/)
  })

  it('returns 401 on missing or incorrect Authorization header', async () => {
    process.env.CRON_SECRET = 'correct-secret'

    const req = new NextRequest('http://localhost/api/cron/recap', {
      method: 'POST',
      headers: { Authorization: 'Bearer wrong-secret' },
    })

    const res = await POST(req)
    expect(res.status).toBe(401)
    const json = await res.json()
    expect(json.error).toMatch(/Unauthorized/)
  })

  it('successfully triggers recap generation for active users with valid secret', async () => {
    process.env.CRON_SECRET = 'valid-recap-secret'

    const { createServiceClient } = await import('@/lib/supabase/server')
    const { generateUserRecaps } = await import('@/lib/services/recap-generator')

    const mockRpc = vi.fn().mockResolvedValue({
      data: ['user-123', 'user-456'],
      error: null,
    })

    vi.mocked(createServiceClient).mockResolvedValue({
      rpc: mockRpc,
    } as unknown as Awaited<ReturnType<typeof createServiceClient>>)

    vi.mocked(generateUserRecaps).mockResolvedValue({
      userId: 'user-123',
      recapsProcessed: 2,
      recapsWritten: 2,
      errors: [],
    })

    const req = new NextRequest('http://localhost/api/cron/recap', {
      method: 'POST',
      headers: { Authorization: 'Bearer valid-recap-secret' },
    })

    const res = await POST(req)
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.ok).toBe(true)
    expect(json.usersCount).toBe(2)
    expect(generateUserRecaps).toHaveBeenCalledTimes(2)
  })
})
