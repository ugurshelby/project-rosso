#!/usr/bin/env node
/**
 * Dil denetimi — arayüzdeki kullanıcıya dönük metinlerin ENVANTERİ (2026-09-24).
 *
 * Amaç: hangi dosyada kaç metin gömülü (sözlüğe taşınmamış), hangisi İngilizce,
 * hangisi Türkçe, hangisi karışık. Çıktı `docs/reference/dil-denetimi-<tarih>.md`.
 *
 * ⚠ Bu bir HEURİSTİKTİR (AST değil): JSX metin düğümleri ve bilinen metin
 * özellikleri (`title`, `placeholder`, `aria-label`, `alt`, `label`, `description`)
 * taranır. Yanlış pozitif/negatif olabilir; hedefi kesin sayı değil, ÖNCELİK
 * sıralamasıdır. Sözlük kullanan dosya (`t(`/`useT`/`getT`) ayrıca işaretlenir.
 *
 * Kullanım: node scripts/dil-denetimi.mjs [--yaz]   (--yaz: raporu docs/ altına yazar)
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'

const KOK = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
const SRC = join(KOK, 'src')
const YAZ = process.argv.includes('--yaz')

const TR_HARF = /[ğüşıöçİĞÜŞÖÇ]/
const TR_KELIME = /\b(ve|bir|için|ile|değil|yok|var|daha|çok|senin|sen|bu|şu|kadar|olarak|gibi|yükle|bağla|kur|devam|geri|kaydet|hesap|veri|dinleme|geçmiş|profil|kullanıcı|şifre|giriş|çıkış)\b/i
const EN_KELIME = /\b(the|and|your|you|with|for|to|of|is|are|this|that|connect|upload|your|please|not|from|will|can|open|first|next|back|save|sign|log|listening|history|profile|account|data|settings)\b/i

const ATLA_DIZIN = new Set(['node_modules', '.next', '__tests__'])
const ATLA_DOSYA = /\.(test|spec)\.tsx?$/

function tara(dizin, cikti = []) {
  for (const ad of readdirSync(dizin)) {
    if (ATLA_DIZIN.has(ad)) continue
    const yol = join(dizin, ad)
    const st = statSync(yol)
    if (st.isDirectory()) tara(yol, cikti)
    else if (/\.tsx$/.test(ad) && !ATLA_DOSYA.test(ad)) cikti.push(yol)
  }
  return cikti
}

/** JSX metin düğümleri + bilinen metin özellikleri. */
function metinleriCikar(kaynak) {
  const bulunan = []
  // >  Görünür metin  <   (ifade/etiket içermeyen, en az bir harf)
  for (const m of kaynak.matchAll(/>\s*([^<>{}\n][^<>{}]*?)\s*</g)) {
    const t = m[1].trim()
    if (/[A-Za-zĞÜŞİÖÇğüşıöç]{2,}/.test(t) && !/^[\w.$/-]+\(/.test(t)) bulunan.push(t)
  }
  // title="..." placeholder="..." aria-label="..." alt="..." label="..." description="..."
  for (const m of kaynak.matchAll(/\b(?:title|placeholder|aria-label|alt|label|description|cta|subtitle)=(?:"([^"]+)"|\{'([^']+)'\})/g)) {
    const t = (m[1] ?? m[2] ?? '').trim()
    if (/[A-Za-zĞÜŞİÖÇğüşıöç]{2,}/.test(t)) bulunan.push(t)
  }
  return bulunan
}

function dilSinifla(metin) {
  const tr = TR_HARF.test(metin) || TR_KELIME.test(metin)
  const en = EN_KELIME.test(metin)
  if (tr && !en) return 'tr'
  if (en && !tr) return 'en'
  if (tr && en) return 'karisik'
  return 'belirsiz'
}

const dosyalar = tara(SRC)
const satirlar = []
const toplam = { en: 0, tr: 0, karisik: 0, belirsiz: 0 }

for (const dosya of dosyalar) {
  const kaynak = readFileSync(dosya, 'utf8')
  const metinler = metinleriCikar(kaynak)
  const sozlukKullaniyor = /\b(useT|getT)\(|\bt\(\s*['"`]/.test(kaynak)
  if (metinler.length === 0 && !sozlukKullaniyor) continue
  const say = { en: 0, tr: 0, karisik: 0, belirsiz: 0 }
  for (const m of metinler) say[dilSinifla(m)]++
  for (const k of Object.keys(say)) toplam[k] += say[k]
  satirlar.push({
    yol: relative(SRC, dosya).replaceAll('\\', '/'),
    ...say,
    gomulu: metinler.length,
    sozluk: sozlukKullaniyor,
  })
}

const alan = (yol) => {
  if (yol.startsWith('app/(marketing)')) return 'marketing (kendi TR/EN ağacı — kapsam dışı)'
  if (yol.startsWith('app/(auth)')) return 'auth (login/register…)'
  if (yol.startsWith('app/onboarding')) return 'onboarding'
  if (yol.startsWith('app/(dashboard)')) return 'dashboard sayfaları'
  if (yol.startsWith('components/')) return 'ortak bileşenler'
  return 'diğer'
}

const gruplar = new Map()
for (const s of satirlar) {
  const a = alan(s.yol)
  if (!gruplar.has(a)) gruplar.set(a, [])
  gruplar.get(a).push(s)
}

let md = `# Dil denetimi — arayüz metinleri envanteri

**Tarih:** ${new Date().toISOString().slice(0, 10)} · **Üreten:** \`web/scripts/dil-denetimi.mjs\` (heuristik — kesin sayı değil, ÖNCELİK sıralaması)
**Bağlam:** \`docs/plans/yeni-kullanici-deneyimi-quick-start.md\` §13 — uygulamanın ana dili İngilizce, her şeyin Türkçesi olacak.

## Özet

| Sınıf | Metin sayısı |
| ----- | -----------: |
| İngilizce | ${toplam.en} |
| Türkçe | ${toplam.tr} |
| Karışık / belirsiz | ${toplam.karisik + toplam.belirsiz} |
| **Toplam gömülü metin** | **${toplam.en + toplam.tr + toplam.karisik + toplam.belirsiz}** |

Sözlük (\`t()\`/\`useT\`/\`getT\`) kullanan dosya: **${satirlar.filter((s) => s.sozluk).length}** / ${satirlar.length}.

## Nasıl okunur

- **Gömülü** = bileşene doğrudan yazılmış metin (sözlüğe taşınması gerekir).
- TR sütunu yüksek olan dosyalar: ana dil İngilizce olacağı için İngilizce kaynak
  metin + Türkçe karşılık ikilisi yazılmalı.
- "Karışık" dosyalar dil bütünlüğü sorunlu (aynı ekranda iki dil).
- Taşıma sırası: **onboarding → dashboard → nav/ortak bileşenler → diğer sayfalar.**
  Marketing ayrı ağaçta (\`/\` TR + \`/en\`) ve kapsam dışı.

`

const sirali = [...gruplar.entries()].sort((a, b) => {
  const ag = a[1].reduce((n, s) => n + s.gomulu, 0)
  const bg = b[1].reduce((n, s) => n + s.gomulu, 0)
  return bg - ag
})

for (const [ad, liste] of sirali) {
  const gom = liste.reduce((n, s) => n + s.gomulu, 0)
  md += `\n## ${ad} — ${gom} gömülü metin, ${liste.length} dosya\n\n| Dosya | EN | TR | Karışık | Belirsiz | Sözlük |\n| ----- | -: | -: | ------: | -------: | :----: |\n`
  for (const s of liste.sort((a, b) => b.gomulu - a.gomulu).slice(0, 25)) {
    md += `| \`${s.yol}\` | ${s.en} | ${s.tr} | ${s.karisik} | ${s.belirsiz} | ${s.sozluk ? '✓' : ''} |\n`
  }
  if (liste.length > 25) md += `\n_…ve ${liste.length - 25} dosya daha (en çok gömülü metinli 25 gösterildi)._\n`
}

if (YAZ) {
  const cikis = join(KOK, '..', 'docs', 'reference', `dil-denetimi-${new Date().toISOString().slice(0, 10)}.md`)
  writeFileSync(cikis, md, 'utf8')
  console.log(`Rapor yazıldı: ${cikis}`)
} else {
  console.log(md)
}
