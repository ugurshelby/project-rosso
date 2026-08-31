import { describe, expect, it } from 'vitest'
import {
  isClosedPersonalPath,
  isLoginOnlyPath,
  isProtectedPath,
} from './route-access'

describe('isProtectedPath', () => {
  it('dashboard alt-ağacını korur', () => {
    expect(isProtectedPath('/dashboard')).toBe(true)
    expect(isProtectedPath('/recap')).toBe(true)
    expect(isProtectedPath('/journey')).toBe(true)
    expect(isProtectedPath('/taste')).toBe(true)
    expect(isProtectedPath('/playlists')).toBe(true)
    expect(isProtectedPath('/playlists/abc123')).toBe(true)
    expect(isProtectedPath('/migrate')).toBe(true)
    expect(isProtectedPath('/settings')).toBe(true)
    expect(isProtectedPath('/settings/automations')).toBe(true)
  })

  it('yasal metin ve login public kalır', () => {
    expect(isProtectedPath('/help')).toBe(false)
    expect(isProtectedPath('/privacy')).toBe(false)
    expect(isProtectedPath('/login')).toBe(false)
  })

  it('prefix tuzağına düşmez (/settings-x korumalı değil)', () => {
    expect(isProtectedPath('/settings-public')).toBe(false)
    expect(isProtectedPath('/tastemaker')).toBe(false)
  })
})

describe('isLoginOnlyPath', () => {
  it('kök, kayıt, fiyat, blog login’e düşer', () => {
    expect(isLoginOnlyPath('/')).toBe(true)
    expect(isLoginOnlyPath('/register')).toBe(true)
    expect(isLoginOnlyPath('/pricing')).toBe(true)
    expect(isLoginOnlyPath('/blog')).toBe(true)
    expect(isLoginOnlyPath('/blog/isrc-ile-eslestirme')).toBe(true)
    expect(isLoginOnlyPath('/help')).toBe(false)
    expect(isLoginOnlyPath('/privacy')).toBe(false)
  })
})

describe('isClosedPersonalPath', () => {
  it('sosyal yüzeyleri kapatır', () => {
    expect(isClosedPersonalPath('/social')).toBe(true)
    expect(isClosedPersonalPath('/messages/abc')).toBe(true)
    expect(isClosedPersonalPath('/u/ugur')).toBe(true)
    expect(isClosedPersonalPath('/onboarding')).toBe(true)
    expect(isClosedPersonalPath('/dashboard')).toBe(false)
  })
})
