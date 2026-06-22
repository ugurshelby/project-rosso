import { describe, it, expect, beforeEach, afterEach } from 'vitest'

// Must set env before importing (server-only is mocked in vitest setup)
const TEST_KEY = 'test-key-that-is-exactly-32chars!'

describe('token-cipher', () => {
  const originalKey = process.env.TOKEN_ENCRYPTION_KEY

  beforeEach(() => {
    process.env.TOKEN_ENCRYPTION_KEY = TEST_KEY
  })

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.TOKEN_ENCRYPTION_KEY
    } else {
      process.env.TOKEN_ENCRYPTION_KEY = originalKey
    }
  })

  it('round-trips plaintext', async () => {
    const { encrypt, decrypt } = await import('./token-cipher')
    const plain = 'super-secret-oauth-token'
    const cipher = encrypt(plain)
    expect(decrypt(cipher)).toBe(plain)
  })

  it('produces different ciphertext for same plaintext (random IV)', async () => {
    const { encrypt } = await import('./token-cipher')
    const plain = 'same-input'
    expect(encrypt(plain)).not.toBe(encrypt(plain))
  })

  it('throws on tampered ciphertext', async () => {
    const { encrypt, decrypt } = await import('./token-cipher')
    const cipher = encrypt('hello')
    const tampered = cipher.slice(0, -4) + 'XXXX'
    expect(() => decrypt(tampered)).toThrow()
  })

  it('throws when key is missing', async () => {
    delete process.env.TOKEN_ENCRYPTION_KEY
    // Re-import to pick up missing key at call time
    const { encrypt } = await import('./token-cipher')
    expect(() => encrypt('test')).toThrow('TOKEN_ENCRYPTION_KEY')
  })
})
