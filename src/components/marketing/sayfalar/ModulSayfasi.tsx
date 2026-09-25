import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { MarketingAtmosphere } from '@/components/marketing/MarketingAtmosphere'
import { KirintiYolu, ModulYapisalVeri, SssYapisalVeri } from '@/components/seo/structured-data'
import { yerelYol, type Dil } from '@/lib/marketing/dil'
import { marketingMetadata } from '@/lib/marketing/metadata'
import {
  MODUL_ANAHTARLARI,
  MODUL_ICERIGI,
  MODUL_MERKEZI,
  modulAnahtariBul,
  modulYolu,
  type ModulAnahtari,
} from '@/lib/marketing/moduller'

/*
 * ═══ SAYFA İSKELETİ — TASARIM ANTİGRAVİTY'NİN İŞİ ═══════════════════════════
 * Bu bileşen SEO/backend sözleşmesini taşır: doğru başlık hiyerarşisi (tek H1, H2'ler),
 * görünen SSS (yapısal veriyle eşleşir), iç bağlantılar, breadcrumb, CTA. Görsel tasarım
 * (mockup, yerleşim, tipografi, hareket) bilinçli olarak YOK; Antigravity bu iskeletin
 * içeriğini ve anlamsal yapısını koruyarak tasarımı kurar. İçerik: `lib/marketing/moduller.ts`.
 * Plan: docs/plans/modul-tanitim-sayfalari.md
 */

/** `/modules/<slug>` metadata'sı — iki dilin rota dosyası da bunu çağırır. */
export function modulSayfasiMetadata(dil: Dil, slug: string): Metadata {
  const anahtar = modulAnahtariBul(slug)
  if (!anahtar) return { title: dil === 'tr' ? 'Sayfa bulunamadı' : 'Page not found' }
  const c = MODUL_ICERIGI[dil][anahtar]
  return {
    ...marketingMetadata({
      dil,
      yol: modulYolu(anahtar),
      baslik: c.metaBaslik,
      aciklama: c.metaAciklama,
    }),
    keywords: c.anahtarKelimeler,
  }
}

/** Modül tanıtım sayfası — `/modules/[slug]` ve `/en/modules/[slug]`. */
export function ModulSayfasi({ dil, slug }: { dil: Dil; slug: string }) {
  const anahtar = modulAnahtariBul(slug)
  if (!anahtar) notFound()

  const c = MODUL_ICERIGI[dil][anahtar]
  const merkez = MODUL_MERKEZI[dil]
  const yol = modulYolu(anahtar)

  return (
    <main className="mkt-page" data-modul={anahtar}>
      <MarketingAtmosphere />
      <KirintiYolu
        parcalar={[
          { ad: merkez.anaSayfa, yol: yerelYol(dil, '/') },
          { ad: merkez.ustYazi, yol: yerelYol(dil, '/modules') },
          { ad: c.ad, yol: yerelYol(dil, yol) },
        ]}
      />
      <ModulYapisalVeri
        ad={c.ad}
        baslik={c.metaBaslik}
        aciklama={c.metaAciklama}
        yol={yol}
        ozellikler={c.ozellikler}
        anahtarKelimeler={c.anahtarKelimeler}
        dil={dil}
      />
      <SssYapisalVeri sorular={c.sss} />

      <header data-bolum="hero">
        <div className="mkt-eyebrow">{c.ustYazi}</div>
        <h1>{c.baslik}</h1>
        <p>{c.giris}</p>
        <Link href="/register" className="mkt-btn-primary">
          {c.cta}
        </Link>
      </header>

      <section data-bolum="ozellikler" aria-label={c.ad}>
        <ul>
          {c.ozellikler.map((o) => (
            <li key={o}>{o}</li>
          ))}
        </ul>
      </section>

      {c.bolumler.map((b) => (
        <section key={b.baslik} data-bolum="icerik">
          <h2>{b.baslik}</h2>
          {b.govde.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </section>
      ))}

      <section data-bolum="adimlar">
        <ol>
          {c.adimlar.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ol>
      </section>

      <section data-bolum="sss">
        <h2>{dil === 'tr' ? 'Sık sorulan sorular' : 'Frequently asked questions'}</h2>
        {/* Bu sorular SssYapisalVeri ile birebir aynıdır — görünen metin = işaretlenen metin. */}
        {c.sss.map((s) => (
          <details key={s.q}>
            <summary>{s.q}</summary>
            <p>{s.a}</p>
          </details>
        ))}
      </section>

      <nav data-bolum="ilgili" aria-label={dil === 'tr' ? 'Diğer modüller' : 'Other modules'}>
        {c.ilgili.map((k) => (
          <Link key={k} href={yerelYol(dil, modulYolu(k))}>
            {MODUL_ICERIGI[dil][k].ad}
          </Link>
        ))}
        <Link href={yerelYol(dil, '/modules')}>{merkez.ustYazi}</Link>
      </nav>

      <section data-bolum="cta">
        <Link href="/register" className="mkt-btn-primary">
          {c.cta}
        </Link>
      </section>
    </main>
  )
}

/** Modül merkezi metadata'sı — `/modules` ve `/en/modules`. */
export function modulMerkeziMetadata(dil: Dil): Metadata {
  const m = MODUL_MERKEZI[dil]
  return marketingMetadata({ dil, yol: '/modules', baslik: m.metaBaslik, aciklama: m.metaAciklama })
}

/** Modül merkezi — dört modülün listesi; iç bağlantı ve SEO merkezi. */
export function ModulMerkezi({ dil }: { dil: Dil }) {
  const m = MODUL_MERKEZI[dil]
  return (
    <main className="mkt-page" data-modul="merkez">
      <MarketingAtmosphere />
      <KirintiYolu
        parcalar={[
          { ad: m.anaSayfa, yol: yerelYol(dil, '/') },
          { ad: m.ustYazi, yol: yerelYol(dil, '/modules') },
        ]}
      />
      <header data-bolum="hero">
        <div className="mkt-eyebrow">{m.ustYazi}</div>
        <h1>{m.baslik}</h1>
        <p>{m.giris}</p>
      </header>
      <section data-bolum="moduller">
        {MODUL_ANAHTARLARI.map((k: ModulAnahtari) => {
          const c = MODUL_ICERIGI[dil][k]
          return (
            <article key={k}>
              <h2>
                <Link href={yerelYol(dil, modulYolu(k))}>{c.baslik}</Link>
              </h2>
              <p>{c.giris}</p>
            </article>
          )
        })}
      </section>
    </main>
  )
}
