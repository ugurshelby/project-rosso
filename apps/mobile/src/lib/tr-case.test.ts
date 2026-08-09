import { describe, expect, it } from 'vitest'
import { trLower, trUpper } from './tr-case'

/**
 * FAZ 13.1 — Efendim'in ekranında `ŞEHRİME` → `SEHRIME` olmuştu.
 *
 * Bu testler o kaybı dondurur: biri `toUpperCase()`'e geri dönerse ya da
 * bir yere `textTransform: 'uppercase'` sızarsa, karşılaştırma tutmaz.
 */
describe('trUpper', () => {
  it("ş, ç, ğ, ü, ö harflerini KORUR (ASCII'ye düşürmez)", () => {
    expect(trUpper('şehrime')).toBe('ŞEHRİME')
    expect(trUpper('çağrı')).toBe('ÇAĞRI')
    expect(trUpper('güzel över')).toBe('GÜZEL ÖVER')
  })

  it("noktalı i → İ (İngilizce toUpperCase 'I' verirdi)", () => {
    expect(trUpper('istanbul')).toBe('İSTANBUL')
    // Kırığın kanıtı: locale'siz dönüşüm farklı sonuç verir.
    expect('istanbul'.toUpperCase()).not.toBe(trUpper('istanbul'))
  })

  it('noktasız ı → I', () => {
    expect(trUpper('ışık')).toBe('IŞIK')
  })

  it('şarkı/sanatçı etiketleri — kartlarda birebir kullanılanlar', () => {
    expect(trUpper('şarkı')).toBe('ŞARKI')
    expect(trUpper('sanatçı')).toBe('SANATÇI')
    expect(trUpper('baskın tür')).toBe('BASKIN TÜR')
  })
})

describe('trLower', () => {
  it('I → ı, İ → i', () => {
    expect(trLower('IŞIK')).toBe('ışık')
    expect(trLower('İSTANBUL')).toBe('istanbul')
  })
})
