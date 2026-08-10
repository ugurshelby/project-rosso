/**
 * 2025 yıllık recap — seçili kart ekran görüntüleri (tasarım denetimi).
 * Çıktı: lighthouse/app-gorsel-denetim/YYYY-MM-DD/
 */
import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const BASE = 'https://project-rosso.vercel.app'
const OUT = path.join('lighthouse', 'app-gorsel-denetim', '2026-08-10')
const RECAP_PATH = '/recap/2025'
const CARDS = [2, 5, 7, 8, 9, 10, 11, 12, 13]

const VIEWPORTS = [
  { label: 'mobile', width: 375, height: 812 },
  { label: 'tablet', width: 768, height: 1024 },
  { label: 'desktop', width: 1440, height: 900 },
]

function loadEnvLocal() {
  try {
    const raw = readFileSync('.env.local', 'utf8')
    for (const line of raw.split('\n')) {
      const t = line.trim()
      if (!t || t.startsWith('#')) continue
      const i = t.indexOf('=')
      if (i < 1) continue
      const key = t.slice(0, i)
      if (!process.env[key]) process.env[key] = t.slice(i + 1)
    }
  } catch {
    /* */
  }
}

async function login(page) {
  loadEnvLocal()
  const email = process.env.ROSSO_EMAIL
  const password = process.env.ROSSO_PASSWORD
  if (!email || !password) throw new Error('ROSSO_EMAIL / ROSSO_PASSWORD gerekli')

  await page.goto(`${BASE}/login?next=${encodeURIComponent(RECAP_PATH)}`, {
    waitUntil: 'domcontentloaded',
    timeout: 60_000,
  })
  await page.getByRole('textbox', { name: 'E-posta' }).fill(email)
  await page.getByRole('textbox', { name: 'Şifre' }).fill(password)
  await page.getByRole('button', { name: 'Giriş yap' }).click()
  await page.waitForURL((url) => url.pathname.includes('/recap'), { timeout: 60_000 })
}

async function goToCard(page, n) {
  const seg = page.getByRole('button', { name: `${n}. karta git`, exact: true })
  await seg.waitFor({ state: 'visible', timeout: 15_000 })
  await seg.click()
  await page.waitForTimeout(1200)
}

async function main() {
  await mkdir(OUT, { recursive: true })
  const browser = await chromium.launch({ headless: true })

  for (const vp of VIEWPORTS) {
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 2,
      reducedMotion: 'reduce',
    })
    const page = await ctx.newPage()

    await login(page)
    if (!page.url().includes('/recap/2025')) {
      await page.goto(`${BASE}${RECAP_PATH}`, { waitUntil: 'domcontentloaded', timeout: 60_000 })
    }
    await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => {})
    await page.waitForTimeout(1500)

    const totalSeg = await page.locator('[class*="segment"]').count()
    console.log(`${vp.label}: ${totalSeg} segment bulundu`)

    for (const n of CARDS) {
      try {
        await goToCard(page, n)
        const file = path.join(OUT, `recap-2025-kart-${String(n).padStart(2, '0')}-${vp.label}.png`)
        await page.screenshot({ path: file, fullPage: false, timeout: 30_000 })
        console.log(`✓ ${vp.label} kart ${n}`)
      } catch (err) {
        console.warn(`⚠ ${vp.label} kart ${n}: ${err.message}`)
      }
    }

    await ctx.close()
  }

  await browser.close()
  console.log(`\n→ ${OUT}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
