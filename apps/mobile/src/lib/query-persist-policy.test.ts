import { describe, expect, it } from 'vitest'
import {
  QUERY_PERSIST_MAX_AGE_MS,
  shouldPersistQueryKey,
  shouldPersistQueryState,
} from './query-persist-policy'

describe('query-persist-policy', () => {
  it('yalnız success durumu kalıcı', () => {
    expect(shouldPersistQueryState('success')).toBe(true)
    expect(shouldPersistQueryState('error')).toBe(false)
    expect(shouldPersistQueryState('pending')).toBe(false)
  })

  it('auth anahtarları kalıcı cache dışı', () => {
    expect(shouldPersistQueryKey(['recaps', 'monthly'])).toBe(true)
    expect(shouldPersistQueryKey(['auth'])).toBe(false)
    expect(shouldPersistQueryKey(['session', 'user'])).toBe(false)
    expect(shouldPersistQueryKey(['messages', 'conv-id'])).toBe(false)
    expect(shouldPersistQueryKey(['conversations'])).toBe(false)
  })

  it('maxAge 24 saat', () => {
    expect(QUERY_PERSIST_MAX_AGE_MS).toBe(24 * 60 * 60 * 1000)
  })
})
