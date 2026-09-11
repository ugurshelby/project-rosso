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
    expect(isProtectedPath('/social')).toBe(true)
    expect(isProtectedPath('/u')).toBe(true)
    expect(isProtectedPath('/u/ugur')).toBe(true)
  })

  it('yasal metin ve login/register public kalır', () => {
    expect(isProtectedPath('/help')).toBe(false)
    expect(isProtectedPath('/privacy')).toBe(false)
    expect(isProtectedPath('/login')).toBe(false)
    expect(isProtectedPath('/register')).toBe(false)
  })

  it('prefix tuzağına düşmez (/settings-x korumalı değil)', () => {
    expect(isProtectedPath('/settings-public')).toBe(false)
    expect(isProtectedPath('/tastemaker')).toBe(false)
  })
})

describe('isLoginOnlyPath', () => {
  it('kök, fiyat, blog login’e düşer; kayıt sayfası açıktır', () => {
    expect(isLoginOnlyPath('/')).toBe(true)
    expect(isLoginOnlyPath('/register')).toBe(false)
    expect(isLoginOnlyPath('/pricing')).toBe(true)
    expect(isLoginOnlyPath('/blog')).toBe(true)
    expect(isLoginOnlyPath('/blog/isrc-ile-eslestirme')).toBe(true)
    expect(isLoginOnlyPath('/help')).toBe(false)
    expect(isLoginOnlyPath('/privacy')).toBe(false)
  })
})

describe('isClosedPersonalPath', () => {
  it('çok kullanıcılı yapıda sosyal yüzeyleri kapatmaz', () => {
    expect(isClosedPersonalPath('/social')).toBe(false)
    expect(isClosedPersonalPath('/messages/abc')).toBe(false)
    expect(isClosedPersonalPath('/u/ugur')).toBe(false)
    expect(isClosedPersonalPath('/onboarding')).toBe(false)
    expect(isClosedPersonalPath('/dashboard')).toBe(false)
  })
})
