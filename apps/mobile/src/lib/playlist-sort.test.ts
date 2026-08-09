import { describe, expect, it } from 'vitest'
import { sonHareketZamani } from './playlist-sort'

/**
 * FAZ 11.5 — "Yeni" sıralamasının ölçüsü.
 *
 * Bu testin varlık sebebi ölçülmüş bir kırık: canlıda 142 listenin 28'inde
 * `synced_at` NULL ve eski kod onları listenin dibine atıyordu.
 */
describe('sonHareketZamani', () => {
  it('ikisi de doluysa EN YENİYİ seçer', () => {
    const t = sonHareketZamani({
      syncedAt: '2026-07-03T13:13:12Z',
      updatedAt: '2026-08-07T10:30:09Z',
    })
    expect(t).toBe(new Date('2026-08-07T10:30:09Z').getTime())
  })

  it('synced_at NULL ise updated_at devreye girer — dibe düşmez', () => {
    const nullSynced = sonHareketZamani({
      syncedAt: null,
      updatedAt: '2026-08-07T10:30:09Z',
    })
    const eskiSynced = sonHareketZamani({
      syncedAt: '2026-07-03T13:13:12Z',
      updatedAt: '2026-07-03T13:13:12Z',
    })
    // Asıl kırık buydu: 0 dönseydi eski listenin ARKASINA düşerdi.
    expect(nullSynced).toBeGreaterThan(eskiSynced)
  })

  it('updated_at NULL ise synced_at kullanılır', () => {
    expect(sonHareketZamani({ syncedAt: '2026-08-07T10:30:09Z', updatedAt: null })).toBe(
      new Date('2026-08-07T10:30:09Z').getTime(),
    )
  })

  it('ikisi de yoksa 0', () => {
    expect(sonHareketZamani({ syncedAt: null, updatedAt: null })).toBe(0)
  })

  it('geçersiz tarih dizgisi NaN sızdırmaz', () => {
    // `NaN` sıralamaya girerse her karşılaştırma `false` döner ve sıra
    // sessizce bozulur — bu yüzden 0'a indirgeniyor.
    const t = sonHareketZamani({ syncedAt: 'bozuk-tarih', updatedAt: null })
    expect(Number.isNaN(t)).toBe(false)
    expect(t).toBe(0)
  })
})
