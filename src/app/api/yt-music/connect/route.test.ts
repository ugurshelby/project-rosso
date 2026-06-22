// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/auth', () => ({
  getCurrentUser: vi.fn(),
}))
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(() => ({
    from: vi.fn(() => ({
      delete: vi.fn(() => ({
        eq: vi.fn(() => ({
          eq: vi.fn(() => ({ error: null })),
        })),
      })),
    })),
  })),
}))

import { GET, DELETE } from './route'
import { NextRequest } from 'next/server'
import { getCurrentUser } from '@/lib/auth'

beforeEach(() => {
  vi.clearAllMocks()
  process.env.YOUTUBE_CLIENT_ID = 'yt-client-id'
  process.env.YOUTUBE_REDIRECT_URI = 'http://localhost/api/yt-music/callback'
})

describe('GET /api/yt-music/connect', () => {
  it('returns 401 when unauthenticated', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    const req = new NextRequest('http://localhost/api/yt-music/connect')
    const res = await GET(req)
    expect(res.status).toBe(401)
  })

  it('redirects to google oauth URL and sets state cookie when authenticated', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({ id: 'user-1' } as never)
    const req = new NextRequest('http://localhost/api/yt-music/connect')
    const res = await GET(req)
    expect(res.status).toBe(302)
    const location = res.headers.get('location') ?? ''
    expect(location).toContain('accounts.google.com/o/oauth2/v2/auth')
    expect(location).toContain('yt-client-id')
    expect(location).toContain('state=')
    const cookie = res.cookies.get('yt_oauth_state')
    expect(cookie?.value).toBeDefined()
    expect(cookie?.httpOnly).toBe(true)
  })

  it('returns 500 when YOUTUBE_CLIENT_ID missing', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({ id: 'user-1' } as never)
    delete process.env.YOUTUBE_CLIENT_ID
    const req = new NextRequest('http://localhost/api/yt-music/connect')
    const res = await GET(req)
    expect(res.status).toBe(500)
  })
})

describe('DELETE /api/yt-music/connect', () => {
  it('returns 401 when unauthenticated', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    const res = await DELETE()
    expect(res.status).toBe(401)
  })

  it('returns 200 on successful disconnect', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({ id: 'user-1' } as never)
    const res = await DELETE()
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.success).toBe(true)
  })
})
