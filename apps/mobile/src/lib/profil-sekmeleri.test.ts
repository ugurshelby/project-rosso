import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Profil sekmeleri — WEB İLE AYNI KALMALI.
 *
 * ─── Neden bir test ─────────────────────────────────────────────────────
 * FAZ PROFİL-REDESIGN mobilde uygulanırken (2026-08-25) sekme grupları
 * web'deki `PROFILE_TABS`ten birebir alındı: Özet · Müzik · İstatistik.
 *
 * Bu keyfi bir kopyalama değil, ürün kararı: aynı ürünü iki platformda
 * farklı gruplamak, kullanıcıya iki ayrı zihin haritası öğretmek olurdu.
 * Kullanıcı webde "Müzik" sekmesinde gördüğü şeyi mobilde de orada arar.
 *
 * Bir taraf değişip diğeri unutulursa hiçbir araç yakalamaz — build geçer,
 * tip doğru, testler yeşil. Bu nöbetçi iki dosyayı KARŞILAŞTIRIR.
 *
 * ⚠ Kaynak okuma yarışa dayanıklı: dosya okunamazsa test kırılmaz ama
 * sessizce de geçmez — okunamayan dosya açıkça raporlanır.
 */

const KOK = join(process.cwd(), '..', '..')
const WEB = join(KOK, 'src', 'components', 'social', 'public-profile-view.tsx')
const MOBIL = join(process.cwd(), 'src', 'screens', 'ProfileScreen.tsx')

function oku(yol: string): string | null {
  try {
    return readFileSync(yol, 'utf8')
  } catch {
    return null
  }
}

/** `{ key: 'ozet', label: 'Özet' }` ve `{ value: 'ozet', … }` ikisini de yakalar. */
function sekmeAnahtarlari(kaynak: string): string[] {
  const anahtarlar: string[] = []
  const kalip = /\{\s*(?:key|value):\s*'([a-z]+)'\s*,\s*label:\s*'([^']+)'\s*\}/g
  let m: RegExpExecArray | null
  while ((m = kalip.exec(kaynak)) !== null) {
    anahtarlar.push(`${m[1]}:${m[2]}`)
  }
  return anahtarlar
}

describe('profil sekmeleri — web ↔ mobil paritesi', () => {
  it('mobil sekmeler web ile BİREBİR aynı', () => {
    const web = oku(WEB)
    const mobil = oku(MOBIL)

    // Sessizce geçme: hangi dosyanın okunamadığı söylensin.
    expect(web, `web kaynağı okunamadı: ${WEB}`).not.toBeNull()
    expect(mobil, `mobil kaynağı okunamadı: ${MOBIL}`).not.toBeNull()

    const webSekmeler = sekmeAnahtarlari(web!)
    const mobilSekmeler = sekmeAnahtarlari(mobil!)

    // Nöbetçi kör kalmasın: hiç sekme bulunamadıysa desen değişmiştir.
    expect(webSekmeler.length, 'web tarafında sekme tanımı bulunamadı').toBeGreaterThan(0)
    expect(mobilSekmeler.length, 'mobil tarafında sekme tanımı bulunamadı').toBeGreaterThan(0)

    expect(mobilSekmeler, 'web ile mobil sekme grupları ayrıştı').toEqual(webSekmeler)
  })

  it('üç grup bekleniyor — sayı sessizce değişmesin', () => {
    const mobil = oku(MOBIL)
    expect(mobil).not.toBeNull()
    const sekmeler = sekmeAnahtarlari(mobil!)

    /*
     * Üç grup bir tasarım kararıdır (web: "Endless Stack Problemi" →
     * üç mantıksal grup). Dördüncü sekme eklemek segmented control'ü
     * dar ekranda kırar — 320px'te etiketler yarıya iner
     * (2026-08-22'de sosyal sekmelerde ölçülmüş bir kırık).
     */
    expect(sekmeler).toHaveLength(3)
    expect(sekmeler.map((s) => s.split(':')[0])).toEqual(['ozet', 'muzik', 'istatistik'])
  })
})

/**
 * Her sekme HER DURUMDA bir şey gösterir — boş sekme yasak.
 *
 * ─── Neden ──────────────────────────────────────────────────────────────
 * İlk uygulamada (2026-08-25) İstatistik ve Müzik sekmeleri yalnız veri
 * VARSA render ediliyordu:
 *
 *     {sekme === 'istatistik' && s ? ( … ) : null}
 *
 * Verisi olmayan kullanıcı sekmeye basınca bomboş bir ekran görüyordu —
 * hata mesajı yok, açıklama yok, iskelet yok. Kullanıcı için bu "uygulama
 * kırıldı" demektir; oysa yalnız veri henüz yok.
 *
 * `feedback_yeni_yuzey_denetim_bosluklari` bu tuzağı zaten adlandırmış:
 * *"sessiz hata"* — ve build/lint/test hiçbirini yakalamaz.
 *
 * Bu test kaynak koddan sekme koşullarını çıkarır: veriye BAĞLI her
 * koşulun bir de olumsuz (boş durum) eşi olmalı.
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

    for (const sekme of ['muzik', 'istatistik']) {
      const kendi = kosullar.filter((k) => k.sekme === sekme)
      // Veriye bağlı (`&&` içeren) bir dal varsa…
      const veriyeBagli = kendi.filter((k) => k.kalan.includes('&&'))
      if (veriyeBagli.length === 0) continue

      // …olumsuz eşi de olmalı (`!` ile başlayan bir kontrol).
      const bosDurum = kendi.some((k) => /&&\s*!/.test(k.kalan))
      expect(
        bosDurum,
        `"${sekme}" sekmesi veri yokken BOŞ kalıyor — boş durum ekle (sessiz hata)`
      ).toBe(true)
    }
  })
})
