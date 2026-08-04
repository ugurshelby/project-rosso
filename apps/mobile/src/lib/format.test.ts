import { describe, it, expect } from 'vitest'
import {
  formatNumber,
  formatPercent,
  formatPercentValue,
  formatHours,
  msToHours,
  formatDuration,
  formatMinutesHuman,
  formatRelativeTime,
  formatPeriodLabel,
  titleCaseGenre,
} from './format'

/**
 * Biçimlendirme smoke testleri.
 *
 * Neden değerli: bu fonksiyonların çıktısı EKRANDA görünen sayının kendisi.
 * Yanlış ayraç, yanlış yuvarlama veya `null` çökmesi build/lint/type-check'in
 * hiçbirinde görünmez — yalnız kullanıcı görür (dashboard §3.5: sayılar veri
 * gibi dizilir, `tr-TR` binlik ayraçla).
 */

describe('formatNumber', () => {
  it('tr-TR binlik ayracı kullanır (nokta, virgül DEĞİL)', () => {
    // 278.923 — dashboard §3.5'teki kanonik örnek.
    expect(formatNumber(278923)).toBe('278.923')
  })

  it('küçük sayıyı olduğu gibi verir', () => {
    expect(formatNumber(0)).toBe('0')
    expect(formatNumber(7)).toBe('7')
  })

  it('null/undefined/NaN geldiğinde ÇÖKMEZ, 0 döner', () => {
    // Paket alanları eksik gelebilir; ekran bu yüzden patlamamalı.
    expect(formatNumber(null)).toBe('0')
    expect(formatNumber(undefined)).toBe('0')
    expect(formatNumber(Number.NaN)).toBe('0')
  })

  it('string sayıyı kabul eder (Postgres bigint JSON’da string döner)', () => {
    expect(formatNumber('16756418085')).toBe('16.756.418.085')
  })
})

describe('formatPercent / formatPercentValue', () => {
  it('oranı yüzdeye çevirir, % işareti BAŞA gelir (Türkçe)', () => {
    expect(formatPercent(0.9485)).toBe('%95')
    expect(formatPercent(0)).toBe('%0')
  })

  it('zaten yüzde olan değeri ikinci kez çarpmaz', () => {
    expect(formatPercentValue(100)).toBe('%100')
    expect(formatPercentValue(42.4)).toBe('%42')
  })

  it('geçersiz girdide çökmez', () => {
    expect(formatPercent(null)).toBe('%0')
    expect(formatPercentValue(undefined)).toBe('%0')
  })
})

describe('msToHours / formatHours', () => {
  it('milisaniyeyi saate çevirir', () => {
    expect(msToHours(3_600_000)).toBe(1)
    // Canlıdan ölçülen gerçek değer (user_stats_pkg.total_ms)
    expect(msToHours(16_756_418_085)).toBe(4655)
  })

  it('saat çıktısı da binlik ayraç alır', () => {
    expect(formatHours(16_756_418_085)).toBe('4.655')
  })

  it('null güvenli', () => {
    expect(msToHours(null)).toBe(0)
    expect(formatHours(undefined)).toBe('0')
  })
})

describe('formatDuration', () => {
  it('şarkı süresini d:ss verir, saniye iki hane', () => {
    expect(formatDuration(225_000)).toBe('3:45')
    expect(formatDuration(65_000)).toBe('1:05')
  })

  it('süre bilinmiyorsa tire döner (0:00 DEĞİL)', () => {
    // "0:00" gerçek bir süre gibi okunur; bilinmeyen ayrı bir durumdur.
    expect(formatDuration(null)).toBe('—')
    expect(formatDuration(0)).toBe('—')
  })
})

describe('formatMinutesHuman', () => {
  it('dakika/saat/gün eşiklerini doğru geçer', () => {
    expect(formatMinutesHuman(48)).toBe('48dk')
    expect(formatMinutesHuman(360)).toBe('6sa')
    expect(formatMinutesHuman(1440)).toBe('1g')
    expect(formatMinutesHuman(17_520)).toBe('12g 4sa')
  })

  it('sıfır ve geçersizde çökmez', () => {
    expect(formatMinutesHuman(0)).toBe('0dk')
    expect(formatMinutesHuman(null)).toBe('0dk')
  })
})

describe('formatRelativeTime', () => {
  it('yakın geçmişi insanca yazar', () => {
    const now = Date.now()
    expect(formatRelativeTime(new Date(now - 30_000).toISOString())).toBe('Az önce')
    expect(formatRelativeTime(new Date(now - 5 * 60_000).toISOString())).toBe('5 dk önce')
    expect(formatRelativeTime(new Date(now - 3 * 3_600_000).toISOString())).toBe('3 sa önce')
  })

  it('GELECEK tarihte "az önce" der, negatif süre üretmez', () => {
    // Cihaz saati sunucudan ileri olabilir; "-2 dk önce" saçma görünür.
    const future = new Date(Date.now() + 60_000).toISOString()
    expect(formatRelativeTime(future)).toBe('Az önce')
  })

  it('boş/geçersiz tarihte null döner (çağıran kendi metnini yazsın)', () => {
    expect(formatRelativeTime(null)).toBeNull()
    expect(formatRelativeTime('')).toBeNull()
    expect(formatRelativeTime('bozuk-tarih')).toBeNull()
  })
})

describe('formatPeriodLabel', () => {
  it('aylık etiketi Türkçe ay adına çevirir', () => {
    expect(formatPeriodLabel('2026-07')).toBe('Temmuz 2026')
    expect(formatPeriodLabel('2026-01')).toBe('Ocak 2026')
    expect(formatPeriodLabel('2026-12')).toBe('Aralık 2026')
  })

  it('yıllık etiketi olduğu gibi bırakır', () => {
    expect(formatPeriodLabel('2026')).toBe('2026')
  })

  it('tanımadığı biçimi bozmadan geçirir', () => {
    expect(formatPeriodLabel('2026-13')).toBe('2026-13') // geçersiz ay
    expect(formatPeriodLabel(null)).toBe('')
  })
})

describe('titleCaseGenre', () => {
  it('tire ve boşlukları koruyarak baş harfleri büyütür', () => {
    expect(titleCaseGenre('hip-hop')).toBe('Hip-Hop')
    expect(titleCaseGenre('alternative rock')).toBe('Alternative Rock')
  })

  it('BÜYÜK HARFE çevirmez (dashboard §4: uppercase yasak)', () => {
    expect(titleCaseGenre('pop')).not.toBe('POP')
    expect(titleCaseGenre('pop')).toBe('Pop')
  })

  it('boş girdide boş döner', () => {
    expect(titleCaseGenre(null)).toBe('')
    expect(titleCaseGenre('')).toBe('')
  })
})
