import { describe, it, expect } from 'vitest'
import { cleanTrackTitle } from './recap-clean-title'

describe('cleanTrackTitle', () => {
  it('parantez süslemesini temizler', () => {
    expect(cleanTrackTitle('Song (feat. X)')).toBe('Song')
  })

  it('Jay-Z gibi tireli adları korur', () => {
    expect(cleanTrackTitle('Jay-Z')).toBe('Jay-Z')
  })

  it('Remix kuyruğunu keser', () => {
    expect(cleanTrackTitle('Six Days - Remix')).toBe('Six Days')
  })

  it('gerçek alt başlığı korur', () => {
    expect(cleanTrackTitle('Cambaz - Saygı1')).toBe('Cambaz - Saygı1')
  })
})
