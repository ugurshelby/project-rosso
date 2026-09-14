import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Profil sekmeleri — Instagram / Spotify Paritesi (Highlights & Stats).
 *
 * ─── Neden bir test ─────────────────────────────────────────────────────
 * Profil ekranı Instagram/Spotify paritesine kavuşturulduğunda 2'li akışkan
 * SegmentedControl yapısına geçti: Highlights (Müzik Zevki) & Stats (İstatistikler).
 *
 * Her iki sekmenin de veri yokken dürüst bir boş durum (EmptyState) göstermesi
 * zorunludur (sessiz hata yasağı: mobil-design.md §8).
 */

const MOBIL = join(process.cwd(), 'src', 'screens', 'ProfileScreen.tsx')

function oku(yol: string): string | null {
  try {
    return readFileSync(yol, 'utf8')
  } catch {
    return null
  }
}

/** `{ value: 'highlights', label: 'Highlights' }` kalıbını yakalar. */
function sekmeAnahtarlari(kaynak: string): string[] {
  const anahtarlar: string[] = []
  const kalip = /\{\s*(?:key|value):\s*'([a-z]+)'\s*,\s*label:\s*'([^']+)'\s*\}/g
  let m: RegExpExecArray | null
  while ((m = kalip.exec(kaynak)) !== null) {
    anahtarlar.push(`${m[1]}:${m[2]}`)
  }
  return anahtarlar
}

describe('profil sekmeleri — 2’li Instagram/Spotify paritesi', () => {
  it('mobil sekmeler 2 gruptan oluşuyor (highlights & stats)', () => {
    const mobil = oku(MOBIL)
    expect(mobil, `mobil kaynağı okunamadı: ${MOBIL}`).not.toBeNull()

    const sekmeler = sekmeAnahtarlari(mobil!)
    expect(sekmeler.length, 'mobil tarafında sekme tanımı bulunamadı').toBeGreaterThan(0)
    expect(sekmeler.map((s) => s.split(':')[0])).toEqual(['highlights', 'stats'])
  })
})

/**
 * Her sekme HER DURUMDA bir şey gösterir — boş sekme yasak.
 */
describe('profil sekmeleri — boş durum kapsaması', () => {
  it('veriye bağlı her sekmenin boş durumu var', () => {
    const mobil = oku(MOBIL)
    expect(mobil, `mobil kaynağı okunamadı: ${MOBIL}`).not.toBeNull()
    const kaynak = mobil!

    /** `sekme === 'x'` geçen tüm koşullar. */
    const kosullar = [...kaynak.matchAll(/sekme === '([a-z]+)'([^?]*)\?/g)].map((m) => ({
      sekme: m[1]!,
      kalan: m[2]!,
    }))

    expect(kosullar.length, 'hiç sekme koşulu bulunamadı').toBeGreaterThan(0)

    for (const sekme of ['highlights', 'stats']) {
      const kendi = kosullar.filter((k) => k.sekme === sekme)
      const veriyeBagli = kendi.filter((k) => k.kalan.includes('&&'))
      if (veriyeBagli.length === 0) continue

      const bosDurum = kendi.some((k) => /&&\s*!/.test(k.kalan))
      expect(
        bosDurum,
        `"${sekme}" sekmesi veri yokken BOŞ kalıyor — boş durum ekle (sessiz hata)`
      ).toBe(true)
    }
  })
})
