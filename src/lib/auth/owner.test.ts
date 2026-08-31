import { afterEach, describe, expect, it, vi } from 'vitest'
import { emailsMatch, isOwner, ownerEmail, ownerLockActive } from './owner'

const KEYS = ['OWNER_EMAIL', 'OWNER_LOCK_IN_TEST'] as const
const original: Record<string, string | undefined> = {}

afterEach(() => {
  for (const k of KEYS) {
    const v = original[k]
    if (v === undefined) delete process.env[k]
    else process.env[k] = v
  }
})

function remember() {
  for (const k of KEYS) {
    if (!(k in original)) original[k] = process.env[k]
  }
}

describe('ownerEmail', () => {
  it('boş ve boşlukları yutar, küçük harfe çevirir', () => {
    expect(ownerEmail('  HolocraftAI@gmail.com  ')).toBe(
      'holocraftai@gmail.com',
    )
    expect(ownerEmail('')).toBe('')
    expect(ownerEmail('   ')).toBe('')
  })

  it('productionda env yokken yedek sahip adresi döner', () => {
    remember()
    vi.stubEnv('NODE_ENV', 'production')
    try {
      expect(ownerEmail('')).toBe('holocraftai@gmail.com')
    } finally {
      vi.unstubAllEnvs()
    }
  })
})

describe('emailsMatch', () => {
  it('büyük/küçük harf duyarsız eşleşir', () => {
    expect(emailsMatch('A@B.com', 'a@b.com')).toBe(true)
    expect(emailsMatch('x@y.com', 'a@b.com')).toBe(false)
    expect(emailsMatch(null, 'a@b.com')).toBe(false)
  })
})

describe('isOwner — kilit açık', () => {
  it('yalnız sahip e-postasını kabul eder', () => {
    remember()
    process.env.OWNER_LOCK_IN_TEST = '1'
    process.env.OWNER_EMAIL = 'holocraftai@gmail.com'
    expect(isOwner({ email: 'holocraftai@gmail.com' })).toBe(true)
    expect(isOwner({ email: 'HOLOCRAFTAI@gmail.com' })).toBe(true)
    expect(isOwner({ email: 'ferzan@example.com' })).toBe(false)
    expect(isOwner({ email: null })).toBe(false)
  })
})

describe('ownerLockActive', () => {
  it('vitest varsayılanında kapalıdır', () => {
    remember()
    delete process.env.OWNER_LOCK_IN_TEST
    expect(ownerLockActive()).toBe(false)
  })
})
