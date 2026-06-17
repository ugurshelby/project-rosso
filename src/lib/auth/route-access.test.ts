import { describe, expect, it } from 'vitest'
import { isProtectedPath } from './route-access'

describe('isProtectedPath', () => {
  it('dashboard alt-ağacını korur', () => {
    expect(isProtectedPath('/dashboard')).toBe(true)
    expect(isProtectedPath('/recap')).toBe(true)
    expect(isProtectedPath('/taste')).toBe(true)
    expect(isProtectedPath('/playlists')).toBe(true)
    expect(isProtectedPath('/playlists/abc123')).toBe(true)
    expect(isProtectedPath('/migrate')).toBe(true)
    expect(isProtectedPath('/settings')).toBe(true)
    expect(isProtectedPath('/settings/automations')).toBe(true)
  })

  it('marketing (public) rotalarını korumaz', () => {
    expect(isProtectedPath('/')).toBe(false)
    expect(isProtectedPath('/pricing')).toBe(false)
    expect(isProtectedPath('/blog')).toBe(false)
    expect(isProtectedPath('/blog/isrc-ile-eslestirme')).toBe(false)
  })

  it('auth rotalarını korumaz (public)', () => {
    expect(isProtectedPath('/login')).toBe(false)
    expect(isProtectedPath('/register')).toBe(false)
    expect(isProtectedPath('/forgot-password')).toBe(false)
  })

  it('prefix tuzağına düşmez (/settings-x korumalı değil)', () => {
    expect(isProtectedPath('/settings-public')).toBe(false)
    expect(isProtectedPath('/tastemaker')).toBe(false)
  })
})
