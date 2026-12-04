import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

vi.mock('@/lib/logging/system-logger', () => ({
  systemLog: vi.fn(),
}))

import { POST } from './route'

const originalEnv = { ...process.env }

function makeReq(body: unknown, auth?: string) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (auth !== undefined) headers.Authorization = auth
  return new NextRequest('https://www.project-rosso.site/api/cron/github-dispatch', {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })
}

beforeEach(() => {
  process.env = {
    ...originalEnv,
    CRON_SECRET: 'cron-secret-test',
    WORKER_GITHUB_PAT: 'ghp_test_token',
    WORKER_GITHUB_REPO: 'ugurshelby/project-rosso',
  }
  vi.restoreAllMocks()
})

describe('POST /api/cron/github-dispatch', () => {
  it('CRON_SECRET yoksa 500 (fail closed)', async () => {
    delete process.env.CRON_SECRET
    const res = await POST(makeReq({ eventType: 'db_yedek' }, 'Bearer cron-secret-test'))
    expect(res.status).toBe(500)
  })

  it('yanlış token 401 döner', async () => {
    const res = await POST(makeReq({ eventType: 'db_yedek' }, 'Bearer wrong'))
    expect(res.status).toBe(401)
  })

  it('izin verilmeyen eventType 422 döner', async () => {
    const res = await POST(makeReq({ eventType: 'evil_event' }, 'Bearer cron-secret-test'))
    expect(res.status).toBe(422)
  })

  it('geçerli istekte GitHub dispatches endpointini çağırır ve 200 döner', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 204 }))
    const res = await POST(
      makeReq({ eventType: 'saglik_alarm', clientPayload: { sorunlar: ['test'] } }, 'Bearer cron-secret-test'),
    )
    expect(res.status).toBe(200)
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.github.com/repos/ugurshelby/project-rosso/dispatches',
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('GitHub 401/500 dönerse 502 döner', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('bad', { status: 401 }))
    const res = await POST(makeReq({ eventType: 'db_yedek' }, 'Bearer cron-secret-test'))
    expect(res.status).toBe(502)
  })
})
