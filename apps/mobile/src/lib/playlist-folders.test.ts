import { describe, expect, it } from 'vitest'
import {
  filterByName,
  groupByYear,
  hasFoldablePlaylists,
  parseMonthFolder,
} from './playlist-folders'

/**
 * FAZ 15.4 — klasörleme mantığı web'den taşındı.
 *
 * Bu testler **paritenin bekçisi**: mobil kopya web'den saparsa aynı
 * kullanıcı aynı listeleri iki platformda farklı gruplanmış görür (§0).
 */
describe('parseMonthFolder', () => {
  it('dört biçimi de tanır', () => {
    expect(parseMonthFolder('2021 · Ağustos')).toMatchObject({ year: '2021', month: 8 })
    expect(parseMonthFolder('Ağustos 2021')).toMatchObject({ year: '2021', month: 8 })
    expect(parseMonthFolder('November 2023')).toMatchObject({ year: '2023', month: 11 })
    expect(parseMonthFolder('2023 November')).toMatchObject({ year: '2023', month: 11 })
  })

  it('Türkçe ay adlarını büyük harfle de tanır (locale duyarlı)', () => {
    // `toLowerCase()` kullanılsaydı 'AĞUSTOS' → 'ağustos' olurdu ama
    // 'ARALIK' → 'aralik' DEĞİL 'aralık' olmalı; sözlükte ikisi de var
    // ama asıl risk 'I' → 'ı' dönüşümü.
    expect(parseMonthFolder('ARALIK 2024')).toMatchObject({ month: 12 })
    expect(parseMonthFolder('MAYIS 2024')).toMatchObject({ month: 5 })
  })

  it('ASCII yazımları da kabul eder (kullanıcı elle yazmış olabilir)', () => {
    expect(parseMonthFolder('Agustos 2021')).toMatchObject({ month: 8 })
    expect(parseMonthFolder('Aralik 2021')).toMatchObject({ month: 12 })
  })

  it('YALNIZ ay ya da YALNIZ yıl klasörlenmez', () => {
    expect(parseMonthFolder('2021')).toBeNull()
    expect(parseMonthFolder('August')).toBeNull()
    expect(parseMonthFolder('RÜYA')).toBeNull()
    expect(parseMonthFolder('')).toBeNull()
  })

  it('makul olmayan yılı almaz', () => {
    expect(parseMonthFolder('Ocak 1850')).toBeNull()
    expect(parseMonthFolder('Ocak 12345')).toBeNull()
  })

  it('Türkçe etiketi tutarlı döndürür (giriş İngilizce olsa bile)', () => {
    expect(parseMonthFolder('November 2023')?.monthLabel).toBe('November')
  })
})

describe('groupByYear', () => {
  const p = (id: string, name: string) => ({ id, name })

  it('en yeni yıl üstte, yıl içinde aylar artan', () => {
    const { folders } = groupByYear([
      p('a', '2021 · Aralık'),
      p('b', '2023 · Ocak'),
      p('c', '2021 · Ocak'),
    ])
    expect(folders.map((f) => f.year)).toEqual(['2023', '2021'])
    expect(folders[1]?.playlists.map((x) => x.id)).toEqual(['c', 'a'])
  })

  it('klasörlenemeyenleri ayırır ve SIRASINI KORUR', () => {
    const { unfoldered } = groupByYear([
      p('z', 'RÜYA'),
      p('y', '2021 · Ocak'),
      p('x', 'Summer Hits'),
    ])
    // Çağıranın sıralaması geçerli — yeniden sıralanmamalı.
    expect(unfoldered.map((u) => u.id)).toEqual(['z', 'x'])
  })

  it('hiç klasörlenebilir yoksa folders boş', () => {
    const { folders, unfoldered } = groupByYear([p('a', 'RÜYA'), p('b', '2021')])
    expect(folders).toHaveLength(0)
    expect(unfoldered).toHaveLength(2)
  })
})

describe('hasFoldablePlaylists', () => {
  it('tek bir ay+yıl listesi yeterli', () => {
    expect(hasFoldablePlaylists([{ id: 'a', name: 'RÜYA' }])).toBe(false)
    expect(
      hasFoldablePlaylists([{ id: 'a', name: 'RÜYA' }, { id: 'b', name: 'Mart 2022' }]),
    ).toBe(true)
  })
})

describe('filterByName', () => {
  const items = [
    { id: '1', name: 'İstanbul Geceleri' },
    { id: '2', name: 'Sabah Kahvesi' },
  ]

  it('büyük/küçük harf duyarsız, Türkçe doğru', () => {
    expect(filterByName(items, 'istanbul')).toHaveLength(1)
    expect(filterByName(items, 'İSTANBUL')).toHaveLength(1)
  })

  it('boş sorgu hepsini döndürür', () => {
    expect(filterByName(items, '   ')).toHaveLength(2)
  })

  it('eşleşme yoksa boş', () => {
    expect(filterByName(items, 'zzz')).toHaveLength(0)
  })
})
