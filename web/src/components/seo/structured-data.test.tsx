import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { YaziYapisalVeri, SssYapisalVeri, KimlikYapisalVeri, AnaSayfaYapisalVeri } from './structured-data'
import { SITE_IDENTITY } from '@/lib/site-identity'

/**
 * Bu testlerin varlık sebebi ölçülmüş bir hatadır (2026-08-21):
 * ilk yazımda kaçış `'<'` şeklindeydi — tek ters bölü. JavaScript
 * bunu doğrudan `<` karakterine çözüyor, yani kod `.replace(/</g, '<')`
 * oluyordu: **koruma hiçbir şey yapmıyordu.** Sahte güvenlik, korumasızlıktan
 * daha tehlikeli çünkü bakan kişi "kaçış var" diye geçiyor.
 *
 * Kaynak koda bakan bir kontrol bu hatayı yakalayamaz; yalnız DAVRANIŞ
 * ölçümü yakalar.
 */

function ciktisi(el: React.ReactElement): string {
  return renderToStaticMarkup(el)
}

describe('JSON-LD script kaçışı', () => {
  it('🔴 başlıktaki </script> bloğu ERKEN KAPATAMAZ', () => {
    const html = ciktisi(
      <YaziYapisalVeri
        baslik={'Kötü</script><img src=x onerror=alert(1)>'}
        ozet="ozet"
        tarih="2026-01-01"
        slug="test"
      />,
    )

    // Ham `</script>` çıktıda GÖRÜNMEMELİ — görünürse HTML ayrıştırıcısı
    // bloğu orada kapatır ve sonrası çalıştırılabilir gövdeye düşer.
    expect(html).not.toContain('</script><img')
    expect(html).toContain('u003c')
  })

  it('`<` ve `>` karakterleri kaçırılır', () => {
    const html = ciktisi(
      <YaziYapisalVeri baslik="a<b>c" ozet="o" tarih="2026-01-01" slug="s" />,
    )
    const govde = html.slice(html.indexOf('>') + 1, html.lastIndexOf('<'))
    expect(govde).not.toContain('<')
    expect(govde).not.toContain('>')
  })

  it('`&` kaçırılır — entity çözümü engellenir', () => {
    const html = ciktisi(
      <YaziYapisalVeri baslik="rock & roll" ozet="o" tarih="2026-01-01" slug="s" />,
    )
    expect(html).toContain('u0026')
  })

  it('kaçırma veriyi BOZMAZ — JSON hâlâ ayrıştırılabilir', () => {
    const baslik = 'Şarkı <b>&</b> "tırnak"'
    const html = ciktisi(
      <YaziYapisalVeri baslik={baslik} ozet="özet" tarih="2026-03-04" slug="deneme" />,
    )
    const ham = html.slice(html.indexOf('>') + 1, html.lastIndexOf('<'))

    const veri = JSON.parse(ham) as { headline: string; datePublished: string }
    // Kaçırılan biçim JSON standardında geçerli: okuyan taraf orijinali görür.
    expect(veri.headline).toBe(baslik)
    expect(veri.datePublished).toBe('2026-03-04')
  })

  it('SSS bloğu da aynı korumadan geçer', () => {
    const html = ciktisi(
      <SssYapisalVeri sorular={[{ q: 'Soru</script>', a: 'Cevap' }]} />,
    )
    expect(html).not.toContain('</script>C')
    expect(html).toContain('u003c')
  })

  it('geçerli JSON-LD üretir — tip ve zorunlu alanlar yerinde', () => {
    const html = ciktisi(
      <YaziYapisalVeri baslik="Normal başlık" ozet="özet" tarih="2026-05-12" slug="isrc" />,
    )
    const veri = JSON.parse(html.slice(html.indexOf('>') + 1, html.lastIndexOf('<'))) as {
      '@type': string
      headline: string
      url: string
    }
    expect(veri['@type']).toBe('BlogPosting')
    expect(veri.headline).toBe('Normal başlık')
    expect(veri.url).toContain('/blog/isrc')
  })
})

/** Çıktıdaki TÜM `application/ld+json` bloklarını ayrıştırır. */
function bloklar(html: string): Array<Record<string, unknown>> {
  return [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(
    (m) => JSON.parse(m[1]) as Record<string, unknown>,
  )
}

/**
 * Kimlik JSON-LD'si doğrulama sürecinde incelenir: yalnız doğrulanabilir
 * alanlar olmalı, uydurma kurumsal bilgi (adres, telefon, çalışan, ödül…) YOK.
 */
describe('KimlikYapisalVeri (kök layout)', () => {
  let blok: Record<string, unknown>[]
  let org: Record<string, unknown>
  let kisi: Record<string, unknown>

  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_ROSSO_INSTANCE', 'personal')
    blok = bloklar(ciktisi(<KimlikYapisalVeri />))
    org = blok.find((b) => b['@type'] === 'Organization')!
    kisi = blok.find((b) => b['@type'] === 'Person')!
  })

  afterEach(() => vi.unstubAllEnvs())

  it('bağımsız kurulum kişisel kimliği yayınlamaz', () => {
    vi.stubEnv('NEXT_PUBLIC_ROSSO_INSTANCE', '')
    expect(bloklar(ciktisi(<KimlikYapisalVeri />))).toEqual([])
  })

  it('bir Organization ve bir Person bloğu üretir', () => {
    expect(blok).toHaveLength(2)
    expect(org).toBeDefined()
    expect(kisi).toBeDefined()
  })

  it('Organization: ad, adres, e-posta, kurucu ve sameAs kimlik sabitinden gelir', () => {
    expect(org.name).toBe(SITE_IDENTITY.productName)
    expect(org.alternateName).toBe(SITE_IDENTITY.projectName)
    expect(org.url).toBe(SITE_IDENTITY.url)
    expect(org.email).toBe(SITE_IDENTITY.email)
    expect(org.sameAs).toEqual([SITE_IDENTITY.linkedin, SITE_IDENTITY.github])
    expect((org.founder as { name: string }).name).toBe(SITE_IDENTITY.founder)
  })

  it('Person: kurucu adı, /about adresi ve sameAs', () => {
    expect(kisi.name).toBe(SITE_IDENTITY.founder)
    expect(kisi.url).toBe(`${SITE_IDENTITY.url}/about`)
    expect(kisi.sameAs).toEqual([SITE_IDENTITY.linkedin, SITE_IDENTITY.github])
  })

  it('Organization.founder, Person ile aynı @id üzerinden bağlanır', () => {
    expect((org.founder as { '@id': string })['@id']).toBe(kisi['@id'])
  })

  it('🔴 doğrulanamayan kurumsal alan YOK (adres, telefon, çalışan, ödül, yatırım…)', () => {
    const yasak = [
      'address',
      'telephone',
      'faxNumber',
      'vatID',
      'taxID',
      'legalName',
      'numberOfEmployees',
      'award',
      'funder',
      'aggregateRating',
      'review',
      'interactionStatistic',
    ]
    for (const alan of yasak) {
      expect(org).not.toHaveProperty(alan)
      expect(kisi).not.toHaveProperty(alan)
    }
  })

  it('🔴 Anthropic/Claude ifadesi içermez', () => {
    expect(JSON.stringify(blok)).not.toMatch(/claude|anthropic/i)
  })
})

describe('AnaSayfaYapisalVeri', () => {
  it('Organization burada TEKRARLANMAZ — kök layout\'taki tek kayıt', () => {
    const tipler = bloklar(ciktisi(<AnaSayfaYapisalVeri dil="tr" />)).map((b) => b['@type'])
    expect(tipler).toContain('WebSite')
    expect(tipler).toContain('SoftwareApplication')
    expect(tipler).not.toContain('Organization')
  })
})
