import { describe, it, expect } from 'vitest'
import { formatMinutes, formatPlays, initialOf } from './history-format'

describe('formatMinutes', () => {
  it('ms → dakikaya yuvarlar', () => {
    expect(formatMinutes(160 * 60000)).toBe('160 dk')
  })
  it('binlik ayraç (en-US)', () => {
    expect(formatMinutes(2847 * 60000)).toBe('2,847 dk')
  })
  it('yarım dakikayı yuvarlar', () => {
    expect(formatMinutes(90 * 1000)).toBe('2 dk') // 1.5 dk → 2
  })
  it('sıfır süre', () => {
    expect(formatMinutes(0)).toBe('0 dk')
  })
})

describe('formatPlays', () => {
  it('çalma sayısı etiketi', () => {
    expect(formatPlays(29)).toBe('29 çalma')
  })
  it('binlik ayraç (en-US)', () => {
    expect(formatPlays(1234)).toBe('1,234 çalma')
  })
})

describe('initialOf', () => {
  it('ilk harfi büyütür (TR)', () => {
    expect(initialOf('istanbul')).toBe('İ') // TR: i → İ
  })
  it('normal isim', () => {
    expect(initialOf('Motive')).toBe('M')
  })
  it('boş isimde nokta', () => {
    expect(initialOf('')).toBe('•')
    expect(initialOf('   ')).toBe('•')
  })
})
