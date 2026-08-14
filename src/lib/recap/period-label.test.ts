import { describe, it, expect } from 'vitest'
import { ayAdiTr, donemEtiketiTr } from './period-label'

describe('recap dönem etiketi — gösterim çevirisi', () => {
  it('İngilizce ay adlarını Türkçeye çevirir', () => {
    expect(donemEtiketiTr('July 2026')).toBe('Temmuz 2026')
    expect(donemEtiketiTr('January 2024')).toBe('Ocak 2024')
    expect(donemEtiketiTr('December 2025')).toBe('Aralık 2025')
  })

  it('yıllık etikete dokunmaz', () => {
    expect(donemEtiketiTr('2025')).toBe('2025')
  })

  it('zaten Türkçe olanı bozmaz', () => {
    expect(donemEtiketiTr('Temmuz 2026')).toBe('Temmuz 2026')
  })

  it('tanınmayan değeri olduğu gibi döndürür (sessizce bozmaz)', () => {
    expect(donemEtiketiTr('Foo 2026')).toBe('Foo 2026')
    expect(ayAdiTr('Foo')).toBe('Foo')
    expect(donemEtiketiTr('')).toBe('')
  })

  it('büyük/küçük harf farkını yok sayar', () => {
    expect(ayAdiTr('JULY')).toBe('Temmuz')
    expect(ayAdiTr('july')).toBe('Temmuz')
  })

  /**
   * 🔴 Nöbetçi: `period_label` aynı zamanda URL anahtarı ve kapak sanatı tohumu.
   * Çeviri YALNIZ gösterimde olmalı — bu test, yardımcının girdiyi değiştirmediğini
   * (saf fonksiyon olduğunu) ve ham değerin elde kaldığını hatırlatır.
   */
  it('girdiyi mutasyona uğratmaz — ham etiket URL/tohum için korunur', () => {
    const ham = 'July 2026'
    const gosterim = donemEtiketiTr(ham)
    expect(ham).toBe('July 2026')
    expect(gosterim).not.toBe(ham)
  })
})
