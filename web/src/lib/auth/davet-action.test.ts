import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('@/lib/observability/logger', () => ({ systemLog: vi.fn() }))

const requireAuthMock = vi.fn()
vi.mock('@/lib/auth', () => ({ requireAuth: () => requireAuthMock() }))

const sahipMiMock = vi.fn()
const davetleriListeleMock = vi.fn()
vi.mock('./davet', async () => {
  const actual = await vi.importActual<typeof import('./davet')>('./davet')
  return {
    ...actual,
    sahipMi: (...args: unknown[]) => sahipMiMock(...args),
    davetleriListele: () => davetleriListeleMock(),
  }
})

const verifyAndSaveByocMock = vi.fn()
const deleteByocMock = vi.fn()
vi.mock('@/lib/spotify/byoc', () => ({
  verifyAndSaveByocCredentials: (...args: unknown[]) => verifyAndSaveByocMock(...args),
  deleteByocCredentials: (...args: unknown[]) => deleteByocMock(...args),
}))

const insertMock = vi.fn()
const upsertMock = vi.fn()
const listUsersMock = vi.fn()
const createUserMock = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  createServiceClient: async () => ({
    from: (table: string) => ({
      insert: (v: unknown) => insertMock(table, v),
      upsert: (v: unknown, o: unknown) => upsertMock(table, v, o),
      delete: () => ({ eq: () => ({ eq: async () => ({ error: null }) }) }),
    }),
    auth: {
      admin: {
        listUsers: () => listUsersMock(),
        createUser: (v: unknown) => createUserMock(v),
      },
    },
  }),
}))

import { arkadasKur, arkadasSpotifyAyarla } from './davet-action'

beforeEach(() => {
  vi.clearAllMocks()
  requireAuthMock.mockResolvedValue({ id: 'owner-1', email: 'owner@example.com' })
  sahipMiMock.mockResolvedValue(true)
  davetleriListeleMock.mockResolvedValue([{ email: 'owner@example.com', sahip: true, created_at: '2026-01-01' }])
  insertMock.mockResolvedValue({ error: null })
  upsertMock.mockResolvedValue({ error: null })
  listUsersMock.mockResolvedValue({ data: { users: [] }, error: null })
  createUserMock.mockResolvedValue({ data: { user: { id: 'friend-1' } }, error: null })
  verifyAndSaveByocMock.mockResolvedValue({ ok: true })
})

describe('arkadasKur', () => {
  it('sahip olmayan kullanıcıyı reddeder', async () => {
    sahipMiMock.mockResolvedValue(false)
    const res = await arkadasKur({ email: 'arkadas@ornek.com', spotifyMode: 'shared' })
    expect(res).toEqual({ ok: false, kod: 'forbidden' })
  })

  it('8 karakterden kısa şifreyi reddeder', async () => {
    const res = await arkadasKur({ email: 'arkadas@ornek.com', password: '123', spotifyMode: 'shared' })
    expect(res).toEqual({ ok: false, kod: 'weak_password' })
  })

  it('tek adımda davet ekler, hesap açar, BYOC doğrular ve allowlist yazar', async () => {
    const res = await arkadasKur({
      email: 'arkadas@ornek.com',
      displayName: 'Emre',
      password: 'GucluSifre123!',
      spotifyMode: 'byoc',
      clientId: 'a'.repeat(32),
      clientSecret: 'b'.repeat(32),
    })

    expect(res).toEqual({ ok: true, hesapOlusturuldu: true, byocKaydedildi: true })
    expect(insertMock).toHaveBeenCalledWith('izinli_eposta', {
      email: 'arkadas@ornek.com',
      sahip: false,
      ekleyen: 'owner-1',
    })
    expect(createUserMock).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'arkadas@ornek.com',
        email_confirm: true,
        user_metadata: { display_name: 'Emre' },
      }),
    )
    expect(verifyAndSaveByocMock).toHaveBeenCalledWith('friend-1', 'a'.repeat(32), 'b'.repeat(32))
    expect(upsertMock).toHaveBeenCalledWith(
      'spotify_allowlist_requests',
      expect.objectContaining({ user_id: 'friend-1', status: 'approved' }),
      { onConflict: 'user_id' },
    )
  })

  it('davet limiti (4) dolduğunda yeni arkadaşı reddeder', async () => {
    davetleriListeleMock.mockResolvedValue([
      { email: 'owner@example.com', sahip: true, created_at: '2026-01-01' },
      { email: 'a@b.com', sahip: false, created_at: '2026-01-02' },
      { email: 'c@b.com', sahip: false, created_at: '2026-01-03' },
      { email: 'd@b.com', sahip: false, created_at: '2026-01-04' },
      { email: 'e@b.com', sahip: false, created_at: '2026-01-05' },
    ])
    const res = await arkadasKur({ email: 'yeni@ornek.com', spotifyMode: 'shared' })
    expect(res).toEqual({ ok: false, kod: 'limit' })
  })
})

describe('arkadasSpotifyAyarla', () => {
  it('davetli olmayan kullanıcı için BYOC değişimini engeller (IDOR koruması)', async () => {
    const res = await arkadasSpotifyAyarla({
      email: 'yabanci@ornek.com',
      clientId: 'a'.repeat(32),
      clientSecret: 'b'.repeat(32),
    })
    expect(res).toEqual({ ok: false, kod: 'forbidden' })
    expect(verifyAndSaveByocMock).not.toHaveBeenCalled()
  })
})
