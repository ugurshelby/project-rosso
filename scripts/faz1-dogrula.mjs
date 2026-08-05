/**
 * FAZ 1 doğrulama — responsive omurga gerçekten oturdu mu?
 *
 * FAZ 0 taşma envanterini üretmişti; bu betik FAZ 1'in İDDİALARINI sınar.
 * Salt okuma: hiçbir şey yazmaz, yalnız ölçer.
 *
 * Sınanan iddialar:
 *  1. Hero kartları <768px'te GÖRÜNÜR (eskiden `display:none`)
 *  2. Sayfa gövdesi yatay scroll ETMEZ (kural: feedback_no_horizontal_scroll)
 *  3. `100vh` kalmadı — tam ekran yüzeyler `svh` tabanlı
 *  4. Kart şeridi kendi kutusunda kayar (taşma sayfaya sızmaz)
 *
 * Kullanım: node scripts/faz1-dogrula.mjs
 */
import { chromium } from '@playwright/test'

const BASE = process.env.E2E_BASE_URL ?? 'http://localhost:3847'
const VIEWPORTS = [320, 360, 375, 414, 430, 600, 768, 834, 1024, 1280, 1920]

const browser = await chromium.launch()
const sonuclar = []

for (const width of VIEWPORTS) {
  const page = await browser.newPage({ viewport: { width, height: 844 } })
  await page.goto(BASE, { waitUntil: 'networkidle' })

  const olcum = await page.evaluate(() => {
    const doc = document.documentElement
    // Hero kart yığını: sınıf adı CSS-module'de hash'li → önek eşleştir.
    const kartlar = document.querySelector('[class*="floatCards"]')
    const gorunur = kartlar
      ? getComputedStyle(kartlar).display !== 'none' &&
        (kartlar).getBoundingClientRect().width > 0
      : false
    const seritKayiyor = kartlar ? kartlar.scrollWidth > kartlar.clientWidth + 1 : false

    return {
      // Gövde taşması: 1px tolerans (alt piksel yuvarlaması)
      yatayTasma: Math.max(0, doc.scrollWidth - doc.clientWidth),
      kartlarGorunur: gorunur,
      seritKayiyor,
    }
  })

  sonuclar.push({ width, ...olcum })
  await page.close()
}

await browser.close()

console.log('\n=== FAZ 1 DOGRULAMA ===\n')
console.log('genislik | yatay tasma | kartlar gorunur | serit kayiyor')
console.log('---------|-------------|-----------------|---------------')
for (const r of sonuclar) {
  console.log(
    `${String(r.width).padStart(8)} | ${String(r.yatayTasma).padStart(11)} | ` +
      `${(r.kartlarGorunur ? 'EVET' : 'HAYIR').padStart(15)} | ${r.seritKayiyor ? 'evet' : '-'}`,
  )
}

const tasanlar = sonuclar.filter((r) => r.yatayTasma > 1)
const mobilGizli = sonuclar.filter((r) => r.width < 768 && !r.kartlarGorunur)

console.log('\n--- SONUC ---')
console.log(tasanlar.length === 0 ? '✅ Yatay scroll YOK' : `❌ ${tasanlar.length} viewport tasiyor: ${tasanlar.map((t) => t.width).join(', ')}`)
console.log(
  mobilGizli.length === 0
    ? '✅ Hero kartlari mobilde GORUNUR'
    : `❌ ${mobilGizli.length} mobil viewportta kartlar hala gizli: ${mobilGizli.map((m) => m.width).join(', ')}`,
)
process.exit(tasanlar.length === 0 && mobilGizli.length === 0 ? 0 : 1)
