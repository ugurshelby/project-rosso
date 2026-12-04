import { beforeEach, describe, expect, it, vi } from 'vitest'

const { sunucuIstemcisi, createServerClientMock, createSupabaseClientMock } = vi.hoisted(() => {
  const s = { tur: 'cerez' }
  return {
    sunucuIstemcisi: s,
    createServerClientMock: vi.fn(() => s),
    createSupabaseClientMock: vi.fn(() => ({ tur: 'service' })),
  }
})

let cerezler: Array<{ name: string; value: string }> = []
vi.mock('next/headers', () => ({
  cookies: async () => ({ getAll: () => cerezler, set: vi.fn() }),
}))
vi.mock('@supabase/ssr', () => ({ createServerClient: createServerClientMock }))
vi.mock('@supabase/supabase-js', () => ({ createClient: createSupabaseClientMock }))

import { createClient, createServiceClient } from './server'

beforeEach(() => {
  cerezler = []
  createServerClientMock.mockClear()
  createSupabaseClientMock.mockClear()
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://ornek.supabase.co'
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon'
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role'
})

describe('createClient', () => {
  it('her zaman cookie tabanlı SSR istemcisi döner', async () => {
    cerezler = [{ name: 'sb-ornek-auth-token', value: 'x' }]
    expect(await createClient()).toBe(sunucuIstemcisi)
    expect(createServerClientMock).toHaveBeenCalledTimes(1)
    expect(createSupabaseClientMock).not.toHaveBeenCalled()
  })
})

describe('createServiceClient', () => {
  it('cookie olmadan service_role istemcisi oluşturur', async () => {
    const svc = await createServiceClient()
    expect(svc).toEqual({ tur: 'service' })
    expect(createSupabaseClientMock).toHaveBeenCalledWith(
      'https://ornek.supabase.co',
      'service-role',
      { auth: { autoRefreshToken: false, persistSession: false } },
    )
  })
})
