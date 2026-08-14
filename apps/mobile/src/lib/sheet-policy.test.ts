import { describe, expect, it } from 'vitest'
import { sheetKapanmali, KAPANMA_HIZI } from './sheet-policy'

/** Tipik panel yüksekliği — eşik 0.32 × 600 = 192px. */
const PANEL = 600

describe('sheetKapanmali', () => {
  it('yavaş ve az sürüklemede AÇIK kalır', () => {
    expect(sheetKapanmali(40, 120, PANEL)).toBe(false)
  })

  it('eşiği geçen mesafede kapanır', () => {
    expect(sheetKapanmali(220, 100, PANEL)).toBe(true)
  })

  /*
   * 🔴 Asıl kural (`apple-design` §6): HIZ tek başına yeter. Kullanıcı
   *    paneli 20px sürükleyip fırlattıysa niyeti kapatmaktır — yalnız
   *    mesafeye bakan bir sheet burada geri zıplayıp kullanıcıyla tartışır.
   */
  it('kısa ama HIZLI savurmada kapanır (mesafe eşiğin altında olsa bile)', () => {
    expect(sheetKapanmali(20, KAPANMA_HIZI + 1, PANEL)).toBe(true)
  })

  it('yukarı savurma ASLA kapatmaz', () => {
    expect(sheetKapanmali(-80, -2000, PANEL)).toBe(false)
  })

  it('eşik tam sınırda kapanmaz (kesin karşılaştırma)', () => {
    // 0.32 × 600 = 192 — tam eşikte "geçmiş" sayılmaz.
    expect(sheetKapanmali(192, 0, PANEL)).toBe(false)
    expect(sheetKapanmali(193, 0, PANEL)).toBe(true)
  })

  it('kısa panelde eşik de kısalır — oransal', () => {
    // 300px panel → eşik 96px. Sabit piksel eşiği burada yanlış olurdu.
    expect(sheetKapanmali(100, 0, 300)).toBe(true)
    expect(sheetKapanmali(100, 0, PANEL)).toBe(false)
  })
})
