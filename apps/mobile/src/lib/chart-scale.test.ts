import { describe, expect, it } from 'vitest'
import {
  barHeight,
  findPeakHour,
  hourLabel,
  peakRangeLabel,
  rampIndex,
  type HourlyPoint,
} from './chart-scale'

const veri = (...c: number[]): HourlyPoint[] =>
  c.map((play_count, hour) => ({ hour, play_count }))

describe('findPeakHour', () => {
  it('en yüksek saati bulur', () => {
    expect(findPeakHour(veri(1, 5, 3))).toBe(1)
  })

  it('eşitlikte İLK saati döndürür — kararlı sonuç', () => {
    // Aksi hâlde aynı veriyle her render farklı saat vurgulanabilirdi.
    expect(findPeakHour(veri(4, 4, 4))).toBe(0)
  })

  it('tüm değerler 0 ise null — "zirve yok" ile "saat 0 zirve" karışmaz', () => {
    expect(findPeakHour(veri(0, 0, 0))).toBeNull()
  })

  it('boş dizide null', () => {
    expect(findPeakHour([])).toBeNull()
  })

  it('negatif değerleri yok sayar', () => {
    expect(findPeakHour(veri(-5, 2))).toBe(1)
  })
})

describe('barHeight', () => {
  it('oransal yükseklik verir', () => {
    expect(barHeight(50, 100, 100)).toBe(50)
  })

  it('sıfır değer sıfır yükseklik — çubuk çizilmez', () => {
    expect(barHeight(0, 100, 100)).toBe(0)
  })

  it('çok küçük değer minHeight kadar görünür', () => {
    // Tamamen kaybolan çubuk "veri yok" gibi okunur, oysa veri VAR.
    expect(barHeight(1, 10000, 100, 3)).toBe(3)
  })

  it('max 0 ise sıfır döner (sıfıra bölme yok)', () => {
    expect(barHeight(5, 0, 100)).toBe(0)
  })

  it('değer maxı aşarsa tavanda kalır', () => {
    expect(barHeight(200, 100, 100)).toBe(100)
  })

  it('NaN güvenli', () => {
    expect(barHeight(Number.NaN, 100, 100)).toBe(0)
  })
})

describe('rampIndex', () => {
  it('en yüksek değer en koyu tonu alır (indeks 0)', () => {
    expect(rampIndex(100, 100, 5)).toBe(0)
  })

  it('sıfır değer en açık tonu alır', () => {
    expect(rampIndex(0, 100, 5)).toBe(4)
  })

  it('indeks daima rampa sınırları içinde', () => {
    for (const v of [-10, 0, 1, 50, 100, 500]) {
      const i = rampIndex(v, 100, 5)
      expect(i).toBeGreaterThanOrEqual(0)
      expect(i).toBeLessThanOrEqual(4)
    }
  })

  it('max 0 ise son indeks — grafik boşsa hepsi soluk', () => {
    expect(rampIndex(0, 0, 5)).toBe(4)
  })
})

describe('hourLabel', () => {
  it('tek haneli saati sıfırla doldurur', () => {
    expect(hourLabel(9)).toBe('09:00')
  })

  it('çift haneli saati olduğu gibi bırakır', () => {
    expect(hourLabel(20)).toBe('20:00')
  })

  it('gece yarısı 00:00', () => {
    expect(hourLabel(0)).toBe('00:00')
  })
})

describe('peakRangeLabel', () => {
  it('bir saatlik aralık üretir', () => {
    expect(peakRangeLabel(20)).toBe('20:00 – 21:00')
  })

  it('gün dönümünde sarmalar — 23 → 00', () => {
    expect(peakRangeLabel(23)).toBe('23:00 – 00:00')
  })
})
