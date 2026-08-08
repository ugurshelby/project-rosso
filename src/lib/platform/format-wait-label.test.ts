import { describe, expect, it } from 'vitest'
import { formatWaitLabel } from './format-wait-label'

describe('formatWaitLabel', () => {
  it('saniye döndürür', () => {
    expect(formatWaitLabel(45)).toBe('45 saniye')
  })

  it('dakika döndürür', () => {
    expect(formatWaitLabel(300)).toBe('5 dakika')
  })

  it('saat döndürür', () => {
    expect(formatWaitLabel(7200)).toBe('2 saat')
  })
})
