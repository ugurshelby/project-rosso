import { describe, it, expect } from 'vitest'
import { formatRelativeTime, formatRelativeTimeShort } from './relative-time'

// `now` sabit veriliyor — testler gerçek saate bağlı olmamalı.
const SIMDI = new Date('2026-08-06T12:00:00.000Z')

/** SIMDI'den `ms` kadar ÖNCE bir ISO damgası üretir. */
function once(ms: number): string {
  return new Date(SIMDI.getTime() - ms).toISOString()
}

const DK = 60_000
const SA = 60 * DK
const GUN = 24 * SA

describe('formatRelativeTime', () => {
  it('bir dakikadan yeniyse "az önce"', () => {
    expect(formatRelativeTime(once(0), SIMDI)).toBe('az önce')
    expect(formatRelativeTime(once(59 * 1000), SIMDI)).toBe('az önce')
  })

  it('bir saatten yeniyse dakika verir', () => {
    expect(formatRelativeTime(once(DK), SIMDI)).toBe('1 dakika önce')
    expect(formatRelativeTime(once(12 * DK), SIMDI)).toBe('12 dakika önce')
    expect(formatRelativeTime(once(59 * DK), SIMDI)).toBe('59 dakika önce')
  })

  it('bir günden yeniyse saat verir', () => {
    expect(formatRelativeTime(once(SA), SIMDI)).toBe('1 saat önce')
    expect(formatRelativeTime(once(3 * SA), SIMDI)).toBe('3 saat önce')
    expect(formatRelativeTime(once(23 * SA), SIMDI)).toBe('23 saat önce')
  })

  it('bir haftadan yeniyse gün verir', () => {
    expect(formatRelativeTime(once(GUN), SIMDI)).toBe('1 gün önce')
    expect(formatRelativeTime(once(2 * GUN), SIMDI)).toBe('2 gün önce')
    expect(formatRelativeTime(once(6 * GUN), SIMDI)).toBe('6 gün önce')
  })

  it('bir haftayı geçince tarihe döner', () => {
    // 7 gün önce = 30 Temmuz 2026
    expect(formatRelativeTime(once(7 * GUN), SIMDI)).toBe('30 Temmuz')
    expect(formatRelativeTime(once(30 * GUN), SIMDI)).toBe('7 Temmuz')
  })

  it('farklı yılsa yılı da yazar', () => {
    expect(formatRelativeTime('2025-08-05T10:00:00.000Z', SIMDI)).toBe('5 Ağustos 2025')
  })

  // ⚠ Efendim'in testinde gördüğü tam senaryo: "08.58" yerine "1 gün önce".
  it('Efendim senaryosu: gizem 1 gün önce, nazlı 2 gün önce', () => {
    expect(formatRelativeTime('2026-08-05T08:58:16.120Z', SIMDI)).toBe('1 gün önce')
    expect(formatRelativeTime('2026-08-04T05:58:16.120Z', SIMDI)).toBe('2 gün önce')
    expect(formatRelativeTime('2026-08-06T07:58:16.120Z', SIMDI)).toBe('4 saat önce')
  })

  it('boş/geçersiz girdi boş string döner (çağıran güvenle basar)', () => {
    expect(formatRelativeTime(null, SIMDI)).toBe('')
    expect(formatRelativeTime(undefined, SIMDI)).toBe('')
    expect(formatRelativeTime('', SIMDI)).toBe('')
    expect(formatRelativeTime('gecersiz-tarih', SIMDI)).toBe('')
  })

  it('gelecek tarih "az önce" verir (saat kayması negatif fark üretebilir)', () => {
    const gelecek = new Date(SIMDI.getTime() + 5 * DK).toISOString()
    expect(formatRelativeTime(gelecek, SIMDI)).toBe('az önce')
  })
})

describe('formatRelativeTimeShort', () => {
  it('dar alan için kısaltır', () => {
    expect(formatRelativeTimeShort(once(30 * 1000), SIMDI)).toBe('şimdi')
    expect(formatRelativeTimeShort(once(12 * DK), SIMDI)).toBe('12 dk')
    expect(formatRelativeTimeShort(once(3 * SA), SIMDI)).toBe('3 sa')
    expect(formatRelativeTimeShort(once(2 * GUN), SIMDI)).toBe('2 gün')
    expect(formatRelativeTimeShort(once(10 * GUN), SIMDI)).toBe('27 Tem')
  })

  it('boş girdi boş string', () => {
    expect(formatRelativeTimeShort(null, SIMDI)).toBe('')
    expect(formatRelativeTimeShort('bozuk', SIMDI)).toBe('')
  })
})
