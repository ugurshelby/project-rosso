// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'

const redirectMock = vi.fn((url: string): never => {
  throw new Error(`NEXT_REDIRECT:${url}`)
})

vi.mock('next/navigation', () => ({
  redirect: (url: string) => redirectMock(url),
}))

import PlatformsPage from './page'

describe('Settings PlatformsPage redirect', () => {
  beforeEach(() => {
    redirectMock.mockClear()
  })

  it('parametre yoksa doğrudan /data adresine yönlendirir', async () => {
    await expect(PlatformsPage({ searchParams: Promise.resolve({}) })).rejects.toThrow(
      'NEXT_REDIRECT:/data',
    )
    expect(redirectMock).toHaveBeenCalledWith('/data')
  })

  it('connected ve error parametrelerini URLSearchParams ile aktarır, bilinmeyenleri düşürür', async () => {
    await expect(
      PlatformsPage({
        searchParams: Promise.resolve({
          connected: 'spotify',
          error: 'spotify_denied',
          next: 'https://evil.example',
          foo: 'bar',
        }),
      }),
    ).rejects.toThrow('NEXT_REDIRECT:/data?connected=spotify&error=spotify_denied')
    expect(redirectMock).toHaveBeenCalledWith('/data?connected=spotify&error=spotify_denied')
  })

  it('özel karakterleri kodlar ve dizi parametreleri yoksayar', async () => {
    await expect(
      PlatformsPage({
        searchParams: Promise.resolve({
          connected: ['spotify', 'other'],
          error: 'spotify invalid&x=1',
        }),
      }),
    ).rejects.toThrow('NEXT_REDIRECT:/data?error=spotify+invalid%26x%3D1')
    expect(redirectMock).toHaveBeenCalledWith('/data?error=spotify+invalid%26x%3D1')
  })
})
