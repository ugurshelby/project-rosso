// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
  createServiceClient: vi.fn(),
}))
vi.mock('@/lib/observability/logger', () => ({ systemLog: vi.fn() }))

function jsonReq(body: unknown) {
  return new Request('http://test/api/account/delete', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
  })
}

const VALID = { password: 'pw', confirm: 'HESABIMI SİL' }

describe('POST /api/account/delete', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.resetModules()
  })

  function mockClients(opts: {
    user?: { id: string; email: string } | null
    reauthError?: boolean
    deleteError?: boolean
  }) {
    const deleteUser = vi.fn().mockResolvedValue({
      error: opts.deleteError ? { message: 'fail' } : null,
    })
    const removeFn = vi.fn().mockResolvedValue({ error: null })
    return import('@/lib/supabase/server').then((mod) => {
      ;(mod.createClient as ReturnType<typeof vi.fn>).mockResolvedValue({
        auth: {
          getUser: vi.fn().mockResolvedValue({ data: { user: opts.user ?? null } }),
          signInWithPassword: vi
            .fn()
            .mockResolvedValue({ error: opts.reauthError ? { message: 'bad' } : null }),
          signOut: vi.fn().mockResolvedValue({}),
        },
      })
      ;(mod.createServiceClient as ReturnType<typeof vi.fn>).mockResolvedValue({
        storage: {
          from: vi.fn(() => ({
            list: vi.fn().mockResolvedValue({ data: [{ name: 'job.zip' }] }),
            remove: removeFn,
          })),
        },
        auth: { admin: { deleteUser } },
      })
      return { deleteUser, removeFn }
    })
  }

  it('rejects unauthenticated users with 401', async () => {
    await mockClients({ user: null })
    const { POST } = await import('./route')
    const res = await POST(jsonReq(VALID) as never)
    expect(res.status).toBe(401)
  })

  it('rejects invalid confirmation text with 422', async () => {
    await mockClients({ user: { id: 'u1', email: 'a@b.com' } })
    const { POST } = await import('./route')
    const res = await POST(jsonReq({ password: 'pw', confirm: 'nope' }) as never)
    expect(res.status).toBe(422)
  })

  it('rejects wrong password with 403', async () => {
    await mockClients({ user: { id: 'u1', email: 'a@b.com' }, reauthError: true })
    const { POST } = await import('./route')
    const res = await POST(jsonReq(VALID) as never)
    expect(res.status).toBe(403)
  })

  it('deletes storage files and the auth user on success', async () => {
    const { deleteUser, removeFn } = await mockClients({
      user: { id: 'u1', email: 'a@b.com' },
    })
    const { POST } = await import('./route')
    const res = await POST(jsonReq(VALID) as never)
    expect(res.status).toBe(200)
    expect(removeFn).toHaveBeenCalledWith(['u1/job.zip'])
    expect(deleteUser).toHaveBeenCalledWith('u1')
  })

  it('returns 500 if auth user deletion fails', async () => {
    await mockClients({ user: { id: 'u1', email: 'a@b.com' }, deleteError: true })
    const { POST } = await import('./route')
    const res = await POST(jsonReq(VALID) as never)
    expect(res.status).toBe(500)
  })
})
