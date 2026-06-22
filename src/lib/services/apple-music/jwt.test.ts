// @vitest-environment node
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { decodeJwt, decodeProtectedHeader } from 'jose'

// Valid P-256 PKCS8 key for testing (generated with crypto.generateKeyPairSync)
const TEST_PRIVATE_KEY = `-----BEGIN PRIVATE KEY-----
MIGHAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBG0wawIBAQQgAjhn0++QyCJOpUa3
eXh5cNTCt6cW+KOXgp6b0TJ7yBehRANCAARffo2/GTmkLsb761DghWFtQh250kdp
t0VG64cmCa2Micwpb+zInLJkB0i/fq4y8VyappIuNBk2bD5R7iMqB7Ox
-----END PRIVATE KEY-----`

describe('getAppleDeveloperToken', () => {
  beforeEach(async () => {
    // Reset module cache to clear in-memory token cache
    vi.resetModules()
    process.env.APPLE_TEAM_ID = 'TEAM123456'
    process.env.APPLE_KEY_ID = 'KEY1234567'
    process.env.APPLE_PRIVATE_KEY = TEST_PRIVATE_KEY
  })

  it('returns a signed ES256 JWT with correct claims', async () => {
    const { getAppleDeveloperToken } = await import('./jwt')
    const token = await getAppleDeveloperToken()

    const header = decodeProtectedHeader(token)
    expect(header.alg).toBe('ES256')
    expect(header.kid).toBe('KEY1234567')

    const claims = decodeJwt(token)
    expect(claims.iss).toBe('TEAM123456')
    expect(claims.exp).toBeGreaterThan(Date.now() / 1000)
  })

  it('returns cached token on second call', async () => {
    const { getAppleDeveloperToken } = await import('./jwt')
    const t1 = await getAppleDeveloperToken()
    const t2 = await getAppleDeveloperToken()
    expect(t1).toBe(t2)
  })

  it('throws when env vars are missing', async () => {
    delete process.env.APPLE_TEAM_ID
    const { getAppleDeveloperToken } = await import('./jwt')
    await expect(getAppleDeveloperToken()).rejects.toThrow('Apple Music env vars missing')
  })
})
