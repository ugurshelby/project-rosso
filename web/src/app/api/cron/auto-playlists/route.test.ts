import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST } from './route'

const { generate, record } = vi.hoisted(() => ({ generate: vi.fn(), record: vi.fn() }))
vi.mock('@/lib/services/auto-playlist-generator', () => ({ runAutoPlaylists: generate }))
vi.mock('@/lib/observability/pipeline-run', () => ({ recordPipelineRun: record }))

const secret = 'test-cron-config-only'
const request = (authorization = `Bearer ${secret}`) => new NextRequest('http://localhost/api/cron/auto-playlists', {
  method: 'POST', headers: { authorization },
})

beforeEach(() => {
  vi.resetAllMocks()
  vi.stubEnv('CRON_SECRET', secret)
  record.mockResolvedValue(undefined)
})
afterEach(() => vi.unstubAllEnvs())

describe('automatic playlist cron', () => {
  it.each([
    [['empty'], 0, 200, 'empty'],
    [['completed'], 1, 200, 'success'],
    [['partial'], 0, 503, 'partial'],
    [['completed', 'failed'], 1, 503, 'partial'],
    [['failed'], 0, 500, 'error'],
  ])('records %j and returns the corresponding HTTP status', async (statuses, successful, httpStatus, outcome) => {
    generate.mockResolvedValue({
      rulesProcessed: statuses.length, successful, deadlineReached: false,
      results: statuses.map((status) => ({ status })),
    })
    const response = await POST(request())
    expect(response.status).toBe(httpStatus)
    expect(record).toHaveBeenCalledWith(expect.objectContaining({ outcome, strict: true }))
    expect(generate).toHaveBeenCalledTimes(1)
    expect(generate.mock.calls[0][0]).toBeGreaterThan(Date.now())
    expect(await response.json()).toMatchObject({ ok: httpStatus === 200, successful, outcome })
  })

  it('returns 500 if recording the background run fails', async () => {
    generate.mockResolvedValue({ rulesProcessed: 0, successful: 0, results: [], deadlineReached: false })
    record.mockRejectedValueOnce(new Error('database unavailable'))
    expect((await POST(request())).status).toBe(500)
  })

  it('does not accept a worker key in place of a missing cron key', async () => {
    vi.stubEnv('CRON_SECRET', '')
    vi.stubEnv('WORKER_SHARED_SECRET', secret)
    expect((await POST(request())).status).toBe(500)
    expect(generate).not.toHaveBeenCalled()
  })

  it('rejects a malformed authorization value', async () => {
    expect((await POST(request(`Bearer  ${secret}`))).status).toBe(401)
    expect((await POST(request('Bearer wrong-test-secret'))).status).toBe(401)
    expect((await POST(request(''))).status).toBe(401)
    expect(generate).not.toHaveBeenCalled()
  })
})
