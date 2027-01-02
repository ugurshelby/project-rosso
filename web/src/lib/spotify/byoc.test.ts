// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

/*
 * BYOC (2026-09-23) — bu dosyanın varlık sebebi: kullanıcının kendi Spotify
 * dev app sırrı burada şifrelenip saklanıyor. Yanlış bir dal (doğrulanmamış
 * satırın kullanılması, şifre çözmenin sessizce yutulmaması gerekirken
 * patlaması, paylaşılana düşmenin çalışmaması) doğrudan "kullanıcı
 * kilitlendi" ya da "yanlış sırla bağlanmaya çalışıldı" demek.
 */

vi.mock('@/lib/crypto/token-cipher', () => ({
  encrypt: (v: string) => `enc:${v}`,
  decrypt: (v: string) => {
    if (!v.startsWith('enc:')) throw new Error('Invalid ciphertext format')
    return v.replace('enc:', '')
  },
}))

const { serverEnvMock } = vi.hoisted(() => ({
  serverEnvMock: {
    SPOTIFY_CLIENT_ID: 'shared-id' as string | undefined,
    SPOTIFY_CLIENT_SECRET: 'shared-secret' as string | undefined,
  },
}))

vi.mock('@/lib/env.server', () => ({
  serverEnv: serverEnvMock,
}))

const systemLogMock = vi.fn()
vi.mock('@/lib/observability/logger', () => ({
  systemLog: (...args: unknown[]) => systemLogMock(...args),
}))

const upsertMock = vi.fn(async (_row: Record<string, unknown>) => ({ error: null }))
const deleteEqMock = vi.fn(async () => ({ error: null }))
/** `spotify_byoc_credentials` satırı. */
let maybeSingleResult: { data: Record<string, unknown> | null; error: unknown }
/** `platform_connections` satırı (0341: oauth_client_id). */
let connResult: { data: Record<string, unknown> | null; error: unknown }
/** `izinli_eposta` satırları (küçük harf). */
let izinliEpostalar: Set<string>
/** `izinli_eposta` sorgu hatası simülasyonu. */
let izinliHata: { code?: string; message: string } | null

vi.mock('@/lib/supabase/server', () => ({
  createServiceClient: vi.fn(async () => ({
    from: (table: string) => {
      const filters: Record<string, unknown> = {}
      const sonuc = () => {
        if (table === 'platform_connections') return connResult
        if (table === 'izinli_eposta') {
          if (izinliHata) return { data: null, error: izinliHata }
          const email = typeof filters.email === 'string' ? filters.email : ''
          return izinliEpostalar.has(email)
            ? { data: { email }, error: null }
            : { data: null, error: null }
        }
        return maybeSingleResult
      }
      const zincir = {
        eq: (col: string, val: unknown) => {
          filters[col] = val
          return zincir
        },
        maybeSingle: async () => sonuc(),
      }
      return {
        select: () => zincir,
        upsert: upsertMock,
        delete: () => ({ eq: deleteEqMock }),
      }
    },
  })),
}))

import {
  paylasilanSpotifyAppHazirMi,
  resolveSpotifyClientId,
  resolveSpotifyClientCredentials,
  resolveSpotifyCredentialsForConnection,
  getByocStatus,
  verifyAndSaveByocCredentials,
  deleteByocCredentials,
} from './byoc'

const originalFetch = global.fetch
const VALID_ID = 'a'.repeat(32)
const VALID_SECRET = 'b'.repeat(32)

const OWNER_USER = { id: 'owner-1', email: 'sahip@ornek.com' }
const INVITED_USER = { id: 'friend-1', email: 'davetli@ornek.com' }
const OUTSIDER_USER = { id: 'outsider-1', email: 'dis@ornek.com' }

beforeEach(() => {
  vi.clearAllMocks()
  serverEnvMock.SPOTIFY_CLIENT_ID = 'shared-id'
  serverEnvMock.SPOTIFY_CLIENT_SECRET = 'shared-secret'
  maybeSingleResult = { data: null, error: null }
  connResult = { data: null, error: null }
  izinliEpostalar = new Set(['sahip@ornek.com', 'davetli@ornek.com'])
  izinliHata = null
})

afterEach(() => {
  global.fetch = originalFetch
})

describe('paylasilanSpotifyAppHazirMi', () => {
  it('hem client ID hem secret tanımlıysa true döner', () => {
    expect(paylasilanSpotifyAppHazirMi()).toBe(true)
  })

  it('client ID veya secret eksikse false döner', () => {
    serverEnvMock.SPOTIFY_CLIENT_ID = undefined
    expect(paylasilanSpotifyAppHazirMi()).toBe(false)

    serverEnvMock.SPOTIFY_CLIENT_ID = 'shared-id'
    serverEnvMock.SPOTIFY_CLIENT_SECRET = undefined
    expect(paylasilanSpotifyAppHazirMi()).toBe(false)
  })
})

describe('resolveSpotifyClientId', () => {
  it('üye (sahip ve davetli) BYOC yokken paylaşılan env\'e düşer', async () => {
    maybeSingleResult = { data: null, error: null }
    expect(await resolveSpotifyClientId(OWNER_USER)).toBe('shared-id')
    expect(await resolveSpotifyClientId(INVITED_USER)).toBe('shared-id')
  })

  it('karışık harfli üye e-postasını normalize ederek paylaşılan id döner', async () => {
    const id = await resolveSpotifyClientId({ id: 'friend-1', email: '  Davetli@Ornek.COM ' })
    expect(id).toBe('shared-id')
  })

  it('dış hesap BYOC yokken paylaşılan id alamaz (null döner)', async () => {
    maybeSingleResult = { data: null, error: null }
    expect(await resolveSpotifyClientId(OUTSIDER_USER)).toBeNull()
  })

  it('doğrulanmış BYOC satırı varsa hem üye hem dış hesap kendi id\'sini alır', async () => {
    maybeSingleResult = { data: { client_id: 'user-own-id', verified_at: '2026-09-23T00:00:00Z' }, error: null }
    expect(await resolveSpotifyClientId(OWNER_USER)).toBe('user-own-id')
    expect(await resolveSpotifyClientId(OUTSIDER_USER)).toBe('user-own-id')
  })

  it('doğrulanMAMIŞ BYOC satırı YOK sayılır — üye paylaşılana düşer, dış hesap null alır', async () => {
    maybeSingleResult = { data: { client_id: 'user-own-id', verified_at: null }, error: null }
    expect(await resolveSpotifyClientId(OWNER_USER)).toBe('shared-id')
    expect(await resolveSpotifyClientId(OUTSIDER_USER)).toBeNull()
  })

  it('izinli_eposta sorgusu hata verirse null döner ve hata loglanır', async () => {
    izinliHata = { code: '500', message: 'db down' }
    expect(await resolveSpotifyClientId(OWNER_USER)).toBeNull()
    expect(systemLogMock).toHaveBeenCalledWith(
      expect.objectContaining({
        operation: 'paylasilan_app_uyelik',
        severity: 'error',
      }),
    )
  })
})

describe('resolveSpotifyClientCredentials', () => {
  it('doğrulanmış BYOC satırının sırrını çözüp source=byoc döner (üye ve dış hesap)', async () => {
    maybeSingleResult = {
      data: { client_id: 'user-own-id', client_secret: 'enc:user-secret', verified_at: '2026-09-23T00:00:00Z' },
      error: null,
    }
    expect(await resolveSpotifyClientCredentials(OWNER_USER)).toEqual({
      clientId: 'user-own-id',
      clientSecret: 'user-secret',
      source: 'byoc',
    })
    expect(await resolveSpotifyClientCredentials(OUTSIDER_USER)).toEqual({
      clientId: 'user-own-id',
      clientSecret: 'user-secret',
      source: 'byoc',
    })
  })

  it('BYOC yoksa üye paylaşılan kimlik bilgilerini source=shared ile alır', async () => {
    expect(await resolveSpotifyClientCredentials(OWNER_USER)).toEqual({
      clientId: 'shared-id',
      clientSecret: 'shared-secret',
      source: 'shared',
    })
    expect(await resolveSpotifyClientCredentials(INVITED_USER)).toEqual({
      clientId: 'shared-id',
      clientSecret: 'shared-secret',
      source: 'shared',
    })
  })

  it('BYOC yoksa dış hesap null alır (paylaşılan sır asla dönmez)', async () => {
    expect(await resolveSpotifyClientCredentials(OUTSIDER_USER)).toBeNull()
  })

  it('şifre çözme patlarsa üye paylaşılana düşer, dış hesap null alır', async () => {
    maybeSingleResult = {
      data: { client_id: 'user-own-id', client_secret: 'bozuk-deger', verified_at: '2026-09-23T00:00:00Z' },
      error: null,
    }
    expect((await resolveSpotifyClientCredentials(OWNER_USER))?.source).toBe('shared')
    expect(await resolveSpotifyClientCredentials(OUTSIDER_USER)).toBeNull()
  })

  it('izinli_eposta sorgusu hata verirse null döner ve hata loglanır', async () => {
    izinliHata = { code: '500', message: 'db down' }
    expect(await resolveSpotifyClientCredentials(OWNER_USER)).toBeNull()
    expect(systemLogMock).toHaveBeenCalledWith(
      expect.objectContaining({
        operation: 'paylasilan_app_uyelik',
        severity: 'error',
      }),
    )
  })
})

describe('resolveSpotifyCredentialsForConnection (0341 — bağlantıyı kuran app)', () => {
  const byocSatiri = {
    client_id: 'user-own-id',
    client_secret: 'enc:user-secret',
    verified_at: '2026-09-23T00:00:00Z',
  }

  it('🔴 paylaşılan app\'le kurulmuş bağlantı, BYOC kaydı OLSA BİLE paylaşılanla yenilenir', async () => {
    // Asıl koruma: BYOC OAuth'u yarıda kalan kullanıcının mevcut bağlantısı
    // BYOC kimliğiyle denenip düşürülmemeli.
    maybeSingleResult = { data: byocSatiri, error: null }
    connResult = { data: { oauth_client_id: 'shared-id' }, error: null }
    const creds = await resolveSpotifyCredentialsForConnection('user-1')
    expect(creds).toEqual({ clientId: 'shared-id', clientSecret: 'shared-secret', source: 'shared' })
  })

  it('0341 öncesi bağlantı (oauth_client_id NULL) paylaşılanla yenilenir', async () => {
    maybeSingleResult = { data: byocSatiri, error: null }
    connResult = { data: { oauth_client_id: null }, error: null }
    const creds = await resolveSpotifyCredentialsForConnection('user-1')
    expect(creds?.source).toBe('shared')
  })

  it('BYOC app\'iyle kurulmuş bağlantı BYOC kimliğiyle yenilenir', async () => {
    maybeSingleResult = { data: byocSatiri, error: null }
    connResult = { data: { oauth_client_id: 'user-own-id' }, error: null }
    const creds = await resolveSpotifyCredentialsForConnection('user-1')
    expect(creds).toEqual({ clientId: 'user-own-id', clientSecret: 'user-secret', source: 'byoc' })
  })

  it('bağlantıyı kuran BYOC kimliği artık yoksa null döner (yanlış kimlikle denenmez)', async () => {
    maybeSingleResult = { data: null, error: null }
    connResult = { data: { oauth_client_id: 'user-own-id' }, error: null }
    const creds = await resolveSpotifyCredentialsForConnection('user-1')
    expect(creds).toBeNull()
  })
})

describe('getByocStatus', () => {
  it('satır yoksa configured=false döner', async () => {
    const status = await getByocStatus('user-1')
    expect(status).toEqual({
      configured: false,
      verified: false,
      active: false,
      clientId: null,
      verifiedAt: null,
    })
  })

  it('doğrulanmış ama bağlantı paylaşılan app\'le kuruluysa active=false', async () => {
    maybeSingleResult = { data: { client_id: 'user-own-id', verified_at: '2026-09-23T00:00:00Z' }, error: null }
    connResult = { data: { is_active: true, oauth_client_id: 'shared-id' }, error: null }
    const status = await getByocStatus('user-1')
    expect(status.verified).toBe(true)
    expect(status.active).toBe(false)
  })

  it('bağlantı BYOC app\'iyle kurulu ve aktifse active=true', async () => {
    maybeSingleResult = { data: { client_id: 'user-own-id', verified_at: '2026-09-23T00:00:00Z' }, error: null }
    connResult = { data: { is_active: true, oauth_client_id: 'user-own-id' }, error: null }
    const status = await getByocStatus('user-1')
    expect(status.active).toBe(true)
  })

  it('satır var ama doğrulanmamışsa verified=false, configured=true', async () => {
    maybeSingleResult = { data: { client_id: 'user-own-id', verified_at: null }, error: null }
    const status = await getByocStatus('user-1')
    expect(status.configured).toBe(true)
    expect(status.verified).toBe(false)
  })

  it('SIR asla dönmez — client_secret alanı hiçbir koşulda yanıtta yok', async () => {
    maybeSingleResult = {
      data: { client_id: 'user-own-id', client_secret: 'enc:sir', verified_at: '2026-09-23T00:00:00Z' },
      error: null,
    }
    const status = await getByocStatus('user-1')
    expect(status).not.toHaveProperty('client_secret')
    expect(status).not.toHaveProperty('clientSecret')
    expect(JSON.stringify(status)).not.toContain('sir')
  })
})

describe('verifyAndSaveByocCredentials', () => {
  it('geçersiz biçimdeki (32-hex olmayan) girdiyi Spotify\'a hiç göndermeden reddeder', async () => {
    global.fetch = vi.fn() as unknown as typeof fetch
    const sonuc = await verifyAndSaveByocCredentials('user-1', 'kisa', 'kisa')
    expect(sonuc).toEqual({ ok: false, kod: 'gecersiz_bicim' })
    expect(global.fetch).not.toHaveBeenCalled()
    expect(upsertMock).not.toHaveBeenCalled()
  })

  it('Spotify çifti reddederse (401/400) kaydetmez', async () => {
    global.fetch = vi.fn(async () => ({ ok: false })) as unknown as typeof fetch
    const sonuc = await verifyAndSaveByocCredentials('user-1', VALID_ID, VALID_SECRET)
    expect(sonuc).toEqual({ ok: false, kod: 'spotify_reddetti' })
    expect(upsertMock).not.toHaveBeenCalled()
  })

  it('ağ hatasında db_hatasi değil ag_hatasi döner', async () => {
    global.fetch = vi.fn(async () => {
      throw new Error('network down')
    }) as unknown as typeof fetch
    const sonuc = await verifyAndSaveByocCredentials('user-1', VALID_ID, VALID_SECRET)
    expect(sonuc).toEqual({ ok: false, kod: 'ag_hatasi' })
  })

  it('Spotify onaylarsa ŞİFRELENMİŞ sırla kaydeder, verified_at doldurur', async () => {
    global.fetch = vi.fn(async () => ({ ok: true })) as unknown as typeof fetch
    const sonuc = await verifyAndSaveByocCredentials('user-1', VALID_ID, VALID_SECRET)
    expect(sonuc).toEqual({ ok: true })

    expect(upsertMock).toHaveBeenCalledTimes(1)
    const [row] = upsertMock.mock.calls[0]
    expect(row.user_id).toBe('user-1')
    expect(row.client_id).toBe(VALID_ID)
    // Düz metin DEĞİL — şifreli olmalı (mock cipher "enc:" öneki ekliyor).
    expect(row.client_secret).toBe(`enc:${VALID_SECRET}`)
    expect(row.client_secret).not.toBe(VALID_SECRET)
    expect(row.verified_at).toBeTruthy()
  })

  it('Client ID/Secret\'ı baştaki/sondaki boşluklardan arındırır', async () => {
    global.fetch = vi.fn(async () => ({ ok: true })) as unknown as typeof fetch
    await verifyAndSaveByocCredentials('user-1', `  ${VALID_ID}  `, `\n${VALID_SECRET}\n`)
    const [row] = upsertMock.mock.calls[0]
    expect(row.client_id).toBe(VALID_ID)
  })
})

describe('deleteByocCredentials', () => {
  it('kullanıcının satırını siler', async () => {
    await deleteByocCredentials('user-1')
    expect(deleteEqMock).toHaveBeenCalledWith('user_id', 'user-1')
  })
})
