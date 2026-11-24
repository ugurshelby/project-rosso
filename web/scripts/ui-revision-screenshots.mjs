/**
 * UI revision görsel tur — landing + vitrin + manifesto önizleme.
 * Çıktı: ../rosso-audit/ui-revision/
 *
 * Kullanım: npm run dev ardından node scripts/ui-revision-screenshots.mjs
 */
import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'

const PORT = 3847
const BASE = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`

const WIDTHS = [
  { width: 320, label: '320' },
  { width: 768, label: '768' },
  { width: 1440, label: '1440' },
]

const FREEZE_ANIM = `*, *::before, *::after {
  animation-duration: 0s !important;
  animation-delay: 0s !important;
  transition-duration: 0s !important;
  transition-delay: 0s !important;
}`

async function freeze(page) {
  await page.addStyleTag({ content: FREEZE_ANIM })
}

async function main() {
  const outDir = path.join('..', 'rosso-audit', 'ui-revision')
  await mkdir(outDir, { recursive: true })

  const browser = await chromium.launch()

  for (const { width, label } of WIDTHS) {
    const height = width <= 400 ? 844 : width <= 900 ? 1024 : 900
    const context = await browser.newContext({
      viewport: { width, height },
    })
    const page = await context.newPage()

    // Landing — tam sayfa
    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 60_000 })
    await page.waitForTimeout(1500)
    await freeze(page)
    await page.screenshot({
      path: path.join(outDir, `landing-${label}.png`),
      fullPage: true,
    })

    // Vitrin bölümü — carousel sahnesi.
    // ⚠ 2026-08-08 (M0): eski seçici `[aria-label="Rosso modül vitrini"]`
    //   BAYATTI — A-FAZ 7'de vitrin vibe kartları carousel'ine dönüştü ve
    //   etiket "Vibe kartları vitrini" oldu. Betik 30sn timeout ile çöküyordu.
    //   Ders: seçici bir SÖZLEŞMEDİR; bileşen yeniden yazılınca betik de
    //   güncellenmeli, yoksa baseline sessizce eksik üretilir.
    //   Dayanıklılık için iki etiket de deneniyor (eskisi geri gelirse çalışsın).
    const vitrin = page
      .locator('[aria-label="Vibe kartları vitrini"], [aria-label="Rosso modül vitrini"]')
      .first()
    await vitrin.scrollIntoViewIfNeeded()
    await page.waitForTimeout(800)
    await freeze(page)
    await vitrin.screenshot({
      path: path.join(outDir, `vitrin-${label}.png`),
    })

    // Manifesto önizleme (auth gerektirmez)
    await page.goto(`${BASE}/preview/manifesto`, { waitUntil: 'domcontentloaded', timeout: 60_000 })
    await page.waitForTimeout(1500)
    await freeze(page)
    await page.screenshot({
      path: path.join(outDir, `manifesto-${label}.png`),
      fullPage: false,
    })

    await context.close()
    console.log(`✓ ${label}px`)
  }

  await browser.close()
  console.log('UI revision screenshots → ../rosso-audit/ui-revision/')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
